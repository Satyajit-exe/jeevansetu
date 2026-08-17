import { api, ApiEnvelope } from "@/api/client";
import { Patient, HealthRecord, Emergency, Ambulance, Notification, Referral, Task } from "@/types/entities";

export const patientApi = {
  list: (params?: Record<string, string>) => api.get<ApiEnvelope<Patient[]>>("/patients", { params }).then((r) => r.data),
  get: (id: string) => api.get<ApiEnvelope<Patient>>(`/patients/${id}`).then((r) => r.data.data),
  create: (payload: Partial<Patient>) => api.post<ApiEnvelope<Patient>>("/patients", payload).then((r) => r.data.data),
  update: (id: string, payload: Partial<Patient> & { version?: number }) =>
    api.patch<ApiEnvelope<Patient>>(`/patients/${id}`, payload).then((r) => r.data.data),
};

export const ehrApi = {
  get: (patientId: string) => api.get<ApiEnvelope<HealthRecord>>(`/patients/${patientId}/ehr`).then((r) => r.data.data),
  addEvent: (patientId: string, payload: Record<string, unknown>) =>
    api.post<ApiEnvelope<HealthRecord>>(`/patients/${patientId}/ehr/events`, payload).then((r) => r.data.data),
};

export const emergencyApi = {
  list: (params?: Record<string, string>) => api.get<ApiEnvelope<Emergency[]>>("/emergencies", { params }).then((r) => r.data.data),
  get: (id: string) => api.get<ApiEnvelope<Emergency>>(`/emergencies/${id}`).then((r) => r.data.data),
  trigger: (payload: { patientId: string; type: string; description?: string; location?: { lat: number; lng: number; source: string } }) =>
    api.post<ApiEnvelope<Emergency>>("/emergencies", payload).then((r) => r.data.data),
  updateStatus: (id: string, status: string, note?: string) =>
    api.patch<ApiEnvelope<Emergency>>(`/emergencies/${id}/status`, { status, note }).then((r) => r.data.data),
  sendMessage: (id: string, message: string) => api.post(`/emergencies/${id}/messages`, { message }).then((r) => r.data.data),
  listMessages: (id: string) => api.get(`/emergencies/${id}/messages`).then((r) => r.data.data),
  escalate: (id: string) => api.post<ApiEnvelope<Emergency>>(`/emergencies/${id}/escalate`).then((r) => r.data.data),
};

export const ambulanceApi = {
  list: () => api.get<ApiEnvelope<Ambulance[]>>("/ambulances").then((r) => r.data.data),
  updateStatus: (id: string, status: string) => api.patch(`/ambulances/${id}/status`, { status }).then((r) => r.data.data),
  updateLocation: (id: string, lat: number, lng: number) => api.patch(`/ambulances/${id}/location`, { lat, lng }).then((r) => r.data.data),
};

export const notificationApi = {
  list: () => api.get<ApiEnvelope<Notification[]>>("/notifications").then((r) => r.data),
  markRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch("/notifications/read-all"),
};

export const referralApi = {
  list: (params?: Record<string, string>) => api.get<ApiEnvelope<Referral[]>>("/referrals", { params }).then((r) => r.data.data),
  create: (payload: Record<string, unknown>) => api.post<ApiEnvelope<Referral>>("/referrals", payload).then((r) => r.data.data),
  updateStatus: (id: string, status: string, notes?: string) => api.patch(`/referrals/${id}`, { status, notes }).then((r) => r.data.data),
};

export const taskApi = {
  list: () => api.get<ApiEnvelope<Task[]>>("/tasks").then((r) => r.data.data),
  updateStatus: (id: string, status: string) => api.patch(`/tasks/${id}`, { status }).then((r) => r.data.data),
};

export const aiApi = {
  extract: (text: string) => api.post("/ai/extract", { text }).then((r) => r.data.data),
};

export const hospitalApi = {
  list: () => api.get("/hospitals").then((r) => r.data.data),
};
