# ============================================================
# CarniExpress API · Imagen de producción
# ============================================================
# Build:  docker build -t carniexpress-api .
# Run:    docker run -p 8080:8080 \
#           -e ConnectionStrings__CarniExpress="Host=...;Database=...;Username=...;Password=...;SSL Mode=Require;Trust Server Certificate=true" \
#           -e Jwt__Key="una-clave-de-al-menos-32-bytes" \
#           -e Vapid__PublicKey="..." -e Vapid__PrivateKey="..." \
#           carniexpress-api
# ============================================================

FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src

# Restauración en capa separada para aprovechar la caché de Docker
COPY CarniExpress.Auth.csproj NuGet.config ./
RUN dotnet restore CarniExpress.Auth.csproj

COPY . .
RUN dotnet publish CarniExpress.Auth.csproj -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS final
WORKDIR /app

COPY --from=build /app/publish .

ENV ASPNETCORE_ENVIRONMENT=Production
ENV DOTNET_RUNNING_IN_CONTAINER=true

# Render asigna el puerto mediante la variable PORT (por defecto 8080).
EXPOSE 8080
CMD ["sh", "-c", "ASPNETCORE_URLS=http://+:${PORT:-8080} dotnet CarniExpress.Auth.dll"]
