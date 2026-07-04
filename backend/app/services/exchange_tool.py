import requests
import asyncio
import logging
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type

logger = logging.getLogger(__name__)

class ExchangeRateService:
    BASE_URL = "https://api.exchangerate-api.com/v4/latest/"

    @staticmethod
    @retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=2, max=10), retry=retry_if_exception_type(requests.RequestException))
    def _fetch_exchange_rate(base_currency: str, target_currency: str) -> float | None:
        response = requests.get(f"{ExchangeRateService.BASE_URL}{base_currency}", timeout=5)
        response.raise_for_status()
        data = response.json()
        rates = data.get("rates", {})
        return rates.get(target_currency.upper())

    @staticmethod
    async def get_exchange_rate(base_currency: str, target_currency: str) -> float:
        """
        Asynchronously fetch the exchange rate between base_currency and target_currency.
        """
        if base_currency.upper() == target_currency.upper():
            return 1.0

        rate = await asyncio.to_thread(ExchangeRateService._fetch_exchange_rate, base_currency, target_currency)
        if not rate:
            raise ValueError(f"Could not fetch exchange rate for {base_currency} to {target_currency}")
        return rate

    @staticmethod
    async def convert(base_currency: str, target_currency: str, amount: float) -> dict:
        """
        Convert amount from base to target currency.
        """
        rate = await ExchangeRateService.get_exchange_rate(base_currency, target_currency)
        converted_amount = amount * rate
        return {
            "exchange_rate": rate,
            "converted_amount": round(converted_amount, 2)
        }
