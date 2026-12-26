# Stage 1: Build & Publish
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

COPY backend/Directory.Build.props ./
COPY backend/Wacloud.sln ./
COPY backend/src/Wacloud.Domain/Wacloud.Domain.csproj src/Wacloud.Domain/
COPY backend/src/Wacloud.Application/Wacloud.Application.csproj src/Wacloud.Application/
COPY backend/src/Wacloud.Infrastructure/Wacloud.Infrastructure.csproj src/Wacloud.Infrastructure/
COPY backend/src/Wacloud.Api/Wacloud.Api.csproj src/Wacloud.Api/
COPY backend/tests/Wacloud.Tests/Wacloud.Tests.csproj tests/Wacloud.Tests/

RUN dotnet restore Wacloud.sln

COPY backend/ .
RUN dotnet publish src/Wacloud.Api/Wacloud.Api.csproj -c Release -o /app/publish --no-restore

# Stage 2: Runtime
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app

# Run as non-root user for security
RUN adduser --disabled-password --gecos "" appuser && chown -R appuser /app
USER appuser

COPY --from=build /app/publish .
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080

ENTRYPOINT ["dotnet", "Wacloud.Api.dll"]
