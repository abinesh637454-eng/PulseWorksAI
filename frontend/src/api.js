import axios from "axios";

const api=axios.create({
    baseURL:`${import.meta.env.VITE_API_URL || "http://localhost:3000"}/`
});

let apiURL= import.meta.env.VITE_API_URL;

api.interceptors.request.use((config)=>{
    const token=localStorage.getItem("Token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem("Token");
            localStorage.removeItem("User");
            if (window.location.pathname !== "/login") {
                window.location.replace("/login");
            }
        }
        return Promise.reject(error);
    }
);

export default api;