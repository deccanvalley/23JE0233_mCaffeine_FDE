
import api from "./axios";

export const poApi = {

  list: (view) =>
    api.get("/pos", {
      params: { view }
    }),

  details: (id) =>
    api.get(`/pos/${id}`),

  create: (data, file) => {
    const formData = new FormData();

    formData.append("pdf", file);

    formData.append(
      "data",
      JSON.stringify(data)
    );

    return api.post("/pos", formData);
  },

  update: (id, data) =>
    api.patch(`/pos/${id}`, data),

  submit: (id) =>
    api.post(`/pos/${id}/submit`),

  approve: (id) =>
    api.post(`/pos/${id}/approve`),

  reject: (id, reason) =>
    api.post(`/pos/${id}/reject`, { reason }),

  upload: (file) => {

  const formData = new FormData();

  formData.append("pdf", file);

  return api.post("/pos/upload", formData);
}


};
