import requests
import asyncio
import logging
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type

logger = logging.getLogger(__name__)

class GeocodingService:
    BASE_URL = "https://geocoding-api.open-meteo.com/v1/search"

    @staticmethod
    @retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=2, max=10), retry=retry_if_exception_type(requests.RequestException))
    def _fetch_location(city: str) -> dict | None:
        params = {"name": city, "count": 1, "format": "json"}
        response = requests.get(GeocodingService.BASE_URL, params=params, timeout=5)
        response.raise_for_status()
        data = response.json()
        results = data.get("results")
        if not results:
            return None
        return results[0]

    @staticmethod
    async def get_location_details(city: str) -> dict:
        """
        Fetch location details for a given city asynchronously.
        """
        location_data = await asyncio.to_thread(GeocodingService._fetch_location, city)
        if not location_data:
            raise ValueError(f"Location not found for city: {city}")

        return {
            "country": location_data.get("country", ""),
            "country_code": location_data.get("country_code", ""),
            "latitude": location_data.get("latitude", 0.0),
            "longitude": location_data.get("longitude", 0.0),
            "timezone": location_data.get("timezone", "")
        }
