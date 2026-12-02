FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

ARG VITE_API_URL=https://api.dcollect.debuggerstechnologies.com/api/v1
ARG VITE_DAUTH_API_URL=https://api.dauth.debuggerstechnologies.com
ARG VITE_DAUTH_CLIENT_ID=DAuth-FwDdJUzRGL0fGnjUKLWzLeAIlSpicaJEjRwrxZ24BOM
ARG VITE_DAUTH_REDIRECT_URI=https://dcollect.debuggerstechnologies.com/auth/callback

ENV VITE_API_URL=$VITE_API_URL \
    VITE_DAUTH_API_URL=$VITE_DAUTH_API_URL \
    VITE_DAUTH_CLIENT_ID=$VITE_DAUTH_CLIENT_ID \
    VITE_DAUTH_REDIRECT_URI=$VITE_DAUTH_REDIRECT_URI

RUN npm run build

FROM nginx:alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
