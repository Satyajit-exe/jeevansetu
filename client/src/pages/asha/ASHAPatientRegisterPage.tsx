import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Button } from "@/components/Button";
import { Input, Select, Alert } from "@/components/primitives";
import { patientApi } from "@/api";
import { registerPatientOffline } from "@/offline/sync";
import { useConnectivityStore } from "@/store/connectivityStore";

interface FormValues {
  fullName: string;
  age: number;
  gender: "MALE" | "FEMALE" | "OTHER";
  phone: string;
  address: string;
  village: string;
  district: string;
  landmark?: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  chronicConditions?: string;
}

export default function ASHAPatientRegisterPage() {
  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>();
  const [submitting, setSubmitting] = useState(false);
  const [savedOffline, setSavedOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isOnline = useConnectivityStore((s) => s.isOnline);
  const navigate = useNavigate();

  async function onSubmit(values: FormValues) {
    setSubmitting(true);
    setError(null);
    const payload = {
      fullName: values.fullName,
      age: Number(values.age),
      gender: values.gender,
      phone: values.phone,
      address: values.address,
      village: values.village,
      district: values.district,
      landmark: values.landmark,
      emergencyContact: { name: values.emergencyContactName, phone: values.emergencyContactPhone },
      chronicConditions: values.chronicConditions ? values.chronicConditions.split(",").map((s) => s.trim()) : [],
      currentMedications: [] as string[],
    };

    try {
      if (isOnline) {
        const patient = await patientApi.create(payload);
        navigate(`/asha/patients/${patient._id}`);
      } else {
        await registerPatientOffline(payload);
        setSavedOffline(true);
      }
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Could not save patient. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (savedOffline) {
    return (
      <div className="mx-auto max-w-md text-center">
        <Alert variant="success">Saved on this device. It will sync to the server automatically once you're back online.</Alert>
        <Button className="mt-4" onClick={() => navigate("/asha/patients")}>
          Back to patients
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-4 text-xl font-bold text-gray-900">Register Patient</h1>
      {!isOnline && <Alert variant="warning">You're offline — this will be saved on your device and synced automatically.</Alert>}
      {error && <Alert variant="error">{error}</Alert>}
      <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4 rounded-2xl border border-gray-200 bg-white p-5">
        <Input label="Full name" {...register("fullName", { required: true })} error={errors.fullName && "Required"} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Age" type="number" {...register("age", { required: true, min: 0, max: 130 })} error={errors.age && "Required"} />
          <Select label="Gender" {...register("gender", { required: true })}>
            <option value="MALE">Male</option>
            <option value="FEMALE">Female</option>
            <option value="OTHER">Other</option>
          </Select>
        </div>
        <Input label="Phone" {...register("phone", { required: true })} error={errors.phone && "Required"} />
        <Input label="Address" {...register("address", { required: true })} error={errors.address && "Required"} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Village" {...register("village", { required: true })} error={errors.village && "Required"} />
          <Input label="District" {...register("district", { required: true })} error={errors.district && "Required"} />
        </div>
        <Input label="Landmark" {...register("landmark")} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Emergency contact name" {...register("emergencyContactName", { required: true })} error={errors.emergencyContactName && "Required"} />
          <Input label="Emergency contact phone" {...register("emergencyContactPhone", { required: true })} error={errors.emergencyContactPhone && "Required"} />
        </div>
        <Input label="Chronic conditions (comma separated)" {...register("chronicConditions")} placeholder="e.g. Diabetes, Hypertension" />
        <Button type="submit" className="w-full" loading={submitting}>
          Save Patient
        </Button>
      </form>
    </div>
  );
}
