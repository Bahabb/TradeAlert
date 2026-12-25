import dotenv from "dotenv";
dotenv.config();

export const port = process.env.PORT || 5000;
export const reactUrl = process.env.REACT_APP_URL || "http://localhost:5173"; 
export const corsOrigins = process.env.CORS_ORIGINS?.split(",") || ["http://localhost:5173"];
export const keycloakUrl = process.env.KEYCLOAK_URL || "http://localhost:8080";
export const keycloakRealm = process.env.KEYCLOAK_REALM || "tradealert";
