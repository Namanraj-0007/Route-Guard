import httpx
from django.conf import settings
from django.core.cache import cache
from .risk_engine import classify_condition

def forecast(lat,lon):
    key=f'weather:{lat:.3f}:{lon:.3f}'
    cached=cache.get(key)
    if cached is not None:return cached
    params={'latitude':lat,'longitude':lon,'hourly':'temperature_2m,precipitation,rain,snowfall,wind_speed_10m','wind_speed_unit':'mph','precipitation_unit':'inch','forecast_days':7,'timezone':'UTC'}
    try:
        response=httpx.get(f'{settings.WEATHER_API_BASE_URL}/forecast',params=params,timeout=12);response.raise_for_status();data=response.json()
    except httpx.HTTPError as exc: raise ValueError('Weather forecast provider is unavailable') from exc
    hourly=data.get('hourly',{});result={'time':hourly.get('time',[]),'wind_mph':hourly.get('wind_speed_10m',[]),'rain_in_hr':hourly.get('rain',[]),'snow_in_hr':hourly.get('snowfall',[]),'temperature_c':hourly.get('temperature_2m',[])}
    cache.set(key,result,settings.CACHE_TIMEOUT_SECONDS);return result

def at_time(data,eta):
    stamp=eta.strftime('%Y-%m-%dT%H:00')
    times=data['time']
    if not times:return None
    ix=min(range(len(times)),key=lambda i:abs((eta.timestamp()-__import__('datetime').datetime.fromisoformat(times[i]).replace(tzinfo=__import__('datetime').timezone.utc).timestamp())))
    if abs((eta.timestamp()-__import__('datetime').datetime.fromisoformat(times[ix]).replace(tzinfo=__import__('datetime').timezone.utc).timestamp()))>5400:return None
    def val(k): return data[k][ix] if ix<len(data[k]) else None
    return {'forecast_time':times[ix],'wind_mph':val('wind_mph'),'rain_in_hr':val('rain_in_hr'),'snow_in_hr':val('snow_in_hr'),'temperature_c':val('temperature_c')}
