import requests
from typing import Optional

def get_exchange_rate(base_currency: str, target_currency: str) -> Optional[float]:
    """
    Fetches the latest exchange rate from base_currency to target_currency
    using the ExchangeRate API.
    """
    url = f"https://open.er-api.com/v6/latest/{base_currency.upper()}"
    try:
        response = requests.get(url)
        response.raise_for_status()
        data = response.json()
        rates = data.get("rates", {})
        return rates.get(target_currency.upper())
    except Exception as e:
        print(f"Error fetching exchange rate: {e}")
        return None

def get_geolocation(city: str) -> Optional[dict]:
    """
    Fetches geolocation data (latitude, longitude) for a given city name
    using the Open-Meteo Geocoding API.
    """
    url = f"https://geocoding-api.open-meteo.com/v1/search?name={city}&count=1&language=en&format=json"
    try:
        response = requests.get(url)
        response.raise_for_status()
        data = response.json()
        results = data.get("results", [])
        if results:
            return results[0]
        return None
    except Exception as e:
        print(f"Error fetching geolocation: {e}")
        return None
