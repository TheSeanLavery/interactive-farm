export interface WeatherData {
    windSpeed: number; // km/h
    windDirection: number; // degrees
    isDay: boolean; // 1 or 0 mapped to boolean
    cloudCover: number; // percentage 0-100
    temperature: number; // celsius
    locationName: string; // city or region
}

export class WeatherService {
    public static async getCurrentWeather(): Promise<WeatherData | null> {
        try {
            const position = await this.getPosition();
            const { latitude, longitude } = position.coords;
            
            // 1. Fetch Location Name (Reverse Geocoding)
            let locationName = "Unknown Location";
            try {
                const geoUrl = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10`;
                const geoResponse = await fetch(geoUrl, {
                    headers: { 'Accept-Language': 'en-US,en;q=0.9' }
                });
                if (geoResponse.ok) {
                    const geoData = await geoResponse.json();
                    if (geoData.address) {
                        locationName = geoData.address.city || geoData.address.town || geoData.address.village || geoData.address.county || geoData.address.state || "Unknown Location";
                    }
                }
            } catch (e) {
                console.error("Could not fetch location name", e);
            }

            // 2. Fetch Weather
            const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,wind_speed_10m,wind_direction_10m,is_day,cloud_cover&timezone=auto`;
            
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`Failed to fetch weather: ${response.statusText}`);
            }
            
            const data = await response.json();
            const current = data.current;
            
            return {
                windSpeed: current.wind_speed_10m,
                windDirection: current.wind_direction_10m,
                isDay: current.is_day === 1,
                cloudCover: current.cloud_cover,
                temperature: current.temperature_2m,
                locationName: locationName
            };
        } catch (error) {
            console.error("Error getting weather data:", error);
            return null; // Fallback handled by the caller
        }
    }

    private static getPosition(): Promise<GeolocationPosition> {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error("Geolocation is not supported by this browser."));
                return;
            }
            
            navigator.geolocation.getCurrentPosition(resolve, reject, {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            });
        });
    }
}
