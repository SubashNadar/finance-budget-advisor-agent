from app.repositories.base import BaseRepository
from app.models.exchange_rate_log import ExchangeRateLog

class ExchangeRateLogRepository(BaseRepository[ExchangeRateLog]):
    pass

exchange_rate_log_repo = ExchangeRateLogRepository(ExchangeRateLog)
