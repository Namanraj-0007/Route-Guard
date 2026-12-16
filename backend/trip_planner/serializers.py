from datetime import datetime, timezone
from rest_framework import serializers
class LocationSerializer(serializers.Serializer):
    label=serializers.CharField(required=False,allow_blank=True)
    lat=serializers.FloatField(min_value=-90,max_value=90)
    lon=serializers.FloatField(min_value=-180,max_value=180)
class AnalyzeSerializer(serializers.Serializer):
    origin=LocationSerializer();destination=LocationSerializer()
    departure=serializers.DateTimeField()
    load_weight_lbs=serializers.IntegerField(min_value=1,max_value=200000)
    checkpoint_interval_miles=serializers.ChoiceField(choices=[10,25,50])
