"use client";

import { useEffect, useMemo, useState } from "react";
import { useMerchantLocale } from "@/lib/merchantLocale";
import { normalizeBdPhone } from "@/lib/bdPhone";
import { z } from "zod";
import { FiMapPin } from "react-icons/fi";
import {
  useGetPathaoAreasQuery,
  useGetPathaoCitiesQuery,
  useGetPathaoZonesQuery,
} from "@/features/locations/locationApi";

// Use the ordinary validator so a strict checkout document never probes eval.
z.config({ jitless: true });

export const addressSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters"),
  phone: z
    .string()
    .transform(normalizeBdPhone)
    .pipe(z.string().regex(/^01[3-9]\d{8}$/, "Enter a valid BD mobile number (e.g. 01712345678)")),
  districtId: z.string().min(1, "Please select a district"),
  districtName: z.string(),
  zoneId: z.string().min(1, "Please select a zone"),
  zoneName: z.string(),
  areaId: z.string().min(1, "Please select an area"),
  areaName: z.string(),
  addressLine: z.string().trim().min(5, "Address line must be at least 5 characters"),
  note: z.string(),
  label: z.enum(["home", "office", "other"]),
});

export type AddressFormValue = z.infer<typeof addressSchema>;

type AddressDetailsFormProps = {
  value: AddressFormValue;
  onChange: (nextValue: AddressFormValue) => void;
  title?: string;
  description?: string;
  showHeader?: boolean;
  showNoteField?: boolean;
  className?: string;
  onValidityChange?: (valid: boolean) => void;
};

const addressTypeOptions: Array<{ id: AddressFormValue["label"]; label: string }> = [
  { id: "home", label: "Home Address" },
  { id: "office", label: "Office Address" },
  { id: "other", label: "Other" },
];

export function getAddressLabelName(label: AddressFormValue["label"]) {
  if (label === "office") return "Office Address";
  if (label === "other") return "Other";
  return "Home Address";
}

export default function AddressDetailsForm({
  value,
  onChange,
  title,
  description,
  showHeader = true,
  showNoteField = true,
  className = "",
  onValidityChange,
}: AddressDetailsFormProps) {
  const { t } = useMerchantLocale();
  const [touched, setTouched] = useState<Partial<Record<keyof AddressFormValue, boolean>>>({});
  const { data: cities = [], isFetching: loadingCities, isError: citiesError, refetch: retryCities } = useGetPathaoCitiesQuery();
  const { currentData: zones = [], isFetching: loadingZones, isError: zonesError, refetch: retryZones } = useGetPathaoZonesQuery(value.districtId, {
    skip: !value.districtId,
  });
  const { currentData: areas = [], isFetching: loadingAreas, isError: areasError, refetch: retryAreas } = useGetPathaoAreasQuery(value.zoneId, {
    skip: !value.zoneId,
  });

  const fieldErrors = useMemo<Partial<Record<keyof AddressFormValue, string>>>(() => {
    const result = addressSchema.safeParse(value);
    if (result.success) return {};
    const errs: Partial<Record<keyof AddressFormValue, string>> = {};
    for (const issue of result.error.issues) {
      const key = issue.path[0] as keyof AddressFormValue;
      if (!errs[key]) errs[key] = issue.message;
    }
    return errs;
  }, [value]);

  const selectedArea = areas.find((area) => String(area.area_id) === value.areaId);
  const locationReady = !citiesError && !zonesError && !areasError && !loadingCities && !loadingZones && !loadingAreas
    && cities.some((city) => String(city.city_id) === value.districtId)
    && zones.some((zone) => String(zone.zone_id) === value.zoneId)
    && Boolean(selectedArea) && selectedArea?.home_delivery_available !== false;
  useEffect(() => {
    onValidityChange?.(locationReady && addressSchema.safeParse(value).success);
  }, [locationReady, value, onValidityChange]);
  const locationError = citiesError ? "districts" : zonesError ? "zones" : areasError ? "areas" : null;
  const retryLocations = () => { if (citiesError) void retryCities(); else if (zonesError) void retryZones(); else if (areasError) void retryAreas(); };

  function touch(field: keyof AddressFormValue) {
    setTouched((prev) => ({ ...prev, [field]: true }));
  }

  function fieldError(field: keyof AddressFormValue) {
    const error = touched[field] && fieldErrors[field];
    if (!error) return undefined;
    const messages: Partial<Record<keyof AddressFormValue, string>> = {
      fullName: "নামের ঘরে অন্তত ২টি অক্ষর লিখুন।", phone: "বাংলাদেশের সঠিক মোবাইল নম্বর লিখুন।",
      districtId: "জেলা বেছে নিন।", zoneId: "জোন বেছে নিন।", areaId: "এলাকা বেছে নিন।",
      addressLine: "ঠিকানার ঘরে অন্তত ৫টি অক্ষর লিখুন।",
    };
    return t(error, messages[field] ?? error);
  }

  useEffect(() => {
    if (!value.districtId && value.districtName && cities.length > 0) {
      const matchedCity = cities.find(
        (city) => city.city_name.toLowerCase() === value.districtName.toLowerCase(),
      );

      if (matchedCity) {
        onChange({
          ...value,
          districtId: String(matchedCity.city_id),
          districtName: matchedCity.city_name,
        });
      }
    }
  }, [cities, onChange, value]);

  function updateField<Key extends keyof AddressFormValue>(field: Key, fieldValue: AddressFormValue[Key]) {
    onChange({ ...value, [field]: fieldValue });
  }

  function handleDistrictChange(nextDistrictId: string) {
    const selectedCity = cities.find((city) => String(city.city_id) === nextDistrictId);

    onChange({
      ...value,
      districtId: nextDistrictId,
      districtName: selectedCity?.city_name ?? "",
      zoneId: "",
      zoneName: "",
      areaId: "",
      areaName: "",
    });
  }

  function handleZoneChange(nextZoneId: string) {
    const selectedZone = zones.find((zone) => String(zone.zone_id) === nextZoneId);

    onChange({
      ...value,
      zoneId: nextZoneId,
      zoneName: selectedZone?.zone_name ?? "",
      areaId: "",
      areaName: "",
    });
  }

  useEffect(() => {
    if (!value.zoneId && value.zoneName && zones.length > 0) {
      const matchedZone = zones.find(
        (zone) => zone.zone_name.toLowerCase() === value.zoneName.toLowerCase(),
      );

      if (matchedZone) {
        onChange({
          ...value,
          zoneId: String(matchedZone.zone_id),
          zoneName: matchedZone.zone_name,
        });
      }
    }
  }, [onChange, value, zones]);

  useEffect(() => {
    if (!value.areaId && value.areaName && areas.length > 0) {
      const matchedArea = areas.find(
        (area) => area.area_name.toLowerCase() === value.areaName.toLowerCase(),
      );

      if (matchedArea) {
        onChange({
          ...value,
          areaId: String(matchedArea.area_id),
          areaName: matchedArea.area_name,
        });
      }
    }
  }, [areas, onChange, value]);

  return (
    <section className={`overflow-hidden rounded-[22px] border border-(--color-border) bg-(--color-bg) ${className}`}>
      {showHeader ? (
        <div className="flex items-center gap-3 border-b border-(--color-border) bg-[#f4f6f8] px-5 py-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-(--color-primary-100) text-(--color-primary)">
            <FiMapPin size={18} />
          </div>
          <div>
            <h2 className="text-base font-semibold tracking-[-0.02em] text-(--color-dark)">{title ?? t("Delivery Address", "ডেলিভারির ঠিকানা")}</h2>
            <p className="text-sm text-(--color-text-muted)">{description ?? t("Select district, then zone, then area for the shipping address.", "প্রথমে জেলা, তারপর জোন ও এলাকা বেছে নিন।")}</p>
          </div>
        </div>
      ) : null}

      {locationError ? <div role="alert" className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm">
        <p>{t("Delivery locations could not be loaded. Your details have been kept.", "এলাকার তালিকা আনা যায়নি। আপনার দেওয়া তথ্য আছে।")}</p>
        <button type="button" onClick={retryLocations} className="mt-2 font-semibold underline">{t("Retry delivery locations", "এলাকার তালিকা আবার আনুন")}</button>
      </div> : null}
      <div className="grid gap-4 p-5 md:grid-cols-2">
        <label className="space-y-2 text-sm">
          <span className="font-medium text-(--color-dark)">{t("Full Name", "পুরো নাম")}</span>
          <input
            type="text"
            aria-label={t("Full Name", "পুরো নাম")}
            aria-invalid={Boolean(fieldError("fullName"))}
            value={value.fullName}
            onChange={(event) => updateField("fullName", event.target.value)}
            onBlur={() => touch("fullName")}
            placeholder={t("Enter customer name", "যাঁর কাছে পণ্য পাঠাবেন তাঁর নাম")}
            className={`h-13 w-full rounded-[16px] border bg-(--color-bg) px-4 text-(--color-dark) outline-none transition focus:border-(--color-primary) ${fieldError("fullName") ? "border-[#d2435b]" : "border-(--color-border)"}`}
          />
          {fieldError("fullName") && <p className="text-xs text-[#d2435b]">{fieldError("fullName")}</p>}
        </label>

        <label className="space-y-2 text-sm">
          <span className="font-medium text-(--color-dark)">{t("Phone Number", "মোবাইল নম্বর")}</span>
          <input
            type="tel"
            aria-label={t("Phone Number", "মোবাইল নম্বর")}
            aria-invalid={Boolean(fieldError("phone"))}
            value={value.phone}
            onChange={(event) => updateField("phone", event.target.value)}
            onBlur={() => touch("phone")}
            placeholder="01712345678"
            className={`h-13 w-full rounded-[16px] border bg-(--color-bg) px-4 text-(--color-dark) outline-none transition focus:border-(--color-primary) ${fieldError("phone") ? "border-[#d2435b]" : "border-(--color-border)"}`}
          />
          {fieldError("phone") && <p className="text-xs text-[#d2435b]">{fieldError("phone")}</p>}
        </label>

        <label className="space-y-2 text-sm">
          <span className="font-medium text-(--color-dark)">{t("District", "জেলা")}</span>
          <select
            aria-label={t("District", "জেলা")}
            value={value.districtId}
            onChange={(event) => handleDistrictChange(event.target.value)}
            onBlur={() => touch("districtId")}
            disabled={loadingCities || citiesError}
            className={`h-13 w-full rounded-[16px] border bg-(--color-bg) px-4 text-(--color-dark) outline-none transition focus:border-(--color-primary) ${fieldError("districtId") ? "border-[#d2435b]" : "border-(--color-border)"}`}
          >
            <option value="">{loadingCities ? t("Loading districts...", "জেলার তালিকা আসছে…") : t("Select district", "জেলা বেছে নিন")}</option>
            {cities.map((city) => (
              <option key={city.city_id} value={city.city_id}>
                {city.city_name}
              </option>
            ))}
          </select>
          {fieldError("districtId") && <p className="text-xs text-[#d2435b]">{fieldError("districtId")}</p>}
        </label>

        <label className="space-y-2 text-sm">
          <span className="font-medium text-(--color-dark)">{t("Zone", "জোন")}</span>
          <select
            aria-label={t("Zone", "জোন")}
            value={value.zoneId}
            onChange={(event) => handleZoneChange(event.target.value)}
            onBlur={() => touch("zoneId")}
            disabled={!value.districtId || loadingZones || citiesError || zonesError}
            className={`h-13 w-full rounded-[16px] border bg-(--color-bg) px-4 text-(--color-dark) outline-none transition disabled:cursor-not-allowed disabled:bg-[#f8fafc] disabled:text-(--color-text-muted) focus:border-(--color-primary) ${fieldError("zoneId") ? "border-[#d2435b]" : "border-(--color-border)"}`}
          >
            <option value="">
              {!value.districtId ? t("Select district first", "আগে জেলা বেছে নিন") : loadingZones ? t("Loading zones...", "জোনের তালিকা আসছে…") : t("Select zone", "জোন বেছে নিন")}
            </option>
            {zones.map((zone) => (
              <option key={zone.zone_id} value={zone.zone_id}>
                {zone.zone_name}
              </option>
            ))}
          </select>
          {fieldError("zoneId") && <p className="text-xs text-[#d2435b]">{fieldError("zoneId")}</p>}
        </label>

        <label className="space-y-2 text-sm">
          <span className="font-medium text-(--color-dark)">{t("Area", "এলাকা")}</span>
          <select
            aria-label={t("Area", "এলাকা")}
            value={value.areaId}
            onChange={(event) => {
              const nextAreaId = event.target.value;
              const selectedArea = areas.find((area) => String(area.area_id) === nextAreaId);
              onChange({ ...value, areaId: nextAreaId, areaName: selectedArea?.area_name ?? "" });
            }}
            onBlur={() => touch("areaId")}
            disabled={!value.zoneId || loadingAreas || zonesError || areasError}
            className={`h-13 w-full rounded-[16px] border bg-(--color-bg) px-4 text-(--color-dark) outline-none transition disabled:cursor-not-allowed disabled:bg-[#f8fafc] disabled:text-(--color-text-muted) focus:border-(--color-primary) ${fieldError("areaId") ? "border-[#d2435b]" : "border-(--color-border)"}`}
          >
            <option value="">
              {!value.zoneId ? t("Select zone first", "আগে জোন বেছে নিন") : loadingAreas ? t("Loading areas...", "এলাকার তালিকা আসছে…") : t("Select area", "এলাকা বেছে নিন")}
            </option>
            {areas.map((area) => (
              <option key={area.area_id} value={area.area_id} disabled={area.home_delivery_available === false}>
                {area.area_name}{area.home_delivery_available === false ? t(" — delivery unavailable", " — এখানে ডেলিভারি নেই") : ""}
              </option>
            ))}
          </select>
          {fieldError("areaId") && <p className="text-xs text-[#d2435b]">{fieldError("areaId")}</p>}
        </label>

        <label className="space-y-2 text-sm">
          <span className="font-medium text-(--color-dark)">{t("Address Line", "বিস্তারিত ঠিকানা")}</span>
          <input
            type="text"
            aria-label={t("Address Line", "বিস্তারিত ঠিকানা")}
            aria-invalid={Boolean(fieldError("addressLine"))}
            value={value.addressLine}
            onChange={(event) => updateField("addressLine", event.target.value)}
            onBlur={() => touch("addressLine")}
            placeholder={t("House, road, landmark", "বাড়ি, রাস্তা, কাছের পরিচিত জায়গা")}
            className={`h-13 w-full rounded-[16px] border bg-(--color-bg) px-4 text-(--color-dark) outline-none transition focus:border-(--color-primary) ${fieldError("addressLine") ? "border-[#d2435b]" : "border-(--color-border)"}`}
          />
          {fieldError("addressLine") && <p className="text-xs text-[#d2435b]">{fieldError("addressLine")}</p>}
        </label>

        {showNoteField ? (
          <label className="space-y-2 text-sm md:col-span-2">
            <span className="font-medium text-(--color-dark)">{t("Order Note", "ডেলিভারির নির্দেশনা")}</span>
            <textarea
              rows={4}
              value={value.note}
              onChange={(event) => updateField("note", event.target.value)}
              placeholder={t("Add delivery note or special instruction", "পৌঁছানোর জন্য বাড়তি নির্দেশনা দিন")}
              className="w-full rounded-[16px] border border-(--color-border) bg-(--color-bg) px-4 py-3 text-(--color-dark) outline-none transition focus:border-(--color-primary)"
            />
          </label>
        ) : null}

        <div className="space-y-3 md:col-span-2">
          <span className="text-sm font-medium text-(--color-dark)">{t("Address Type", "ঠিকানার ধরন")}</span>
          <div className="flex flex-wrap items-center gap-6">
            {addressTypeOptions.map((option) => (
              <label key={option.id} className="inline-flex items-center gap-3 text-sm text-(--color-dark)">
                <input
                  type="radio"
                  name="addressType"
                  checked={value.label === option.id}
                  onChange={() => updateField("label", option.id)}
                  className="h-5 w-5 accent-(--color-primary)"
                />
                <span>{t(option.label, { home: "বাসা", office: "অফিস", other: "অন্যান্য" }[option.id])}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
