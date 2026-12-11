from rest_framework import serializers
from .models import Property, Unit, Payment, Issue, Notice


class PropertySerializer(serializers.ModelSerializer):
    class Meta:
        model = Property
        fields = '__all__'
        read_only_fields = ('landlord',)


class UnitSerializer(serializers.ModelSerializer):
    class Meta:
        model = Unit
        fields = '__all__'

    def validate_property(self, value):
        if value.landlord != self.context['request'].user:
            raise serializers.ValidationError('That is not your property.')
        return value


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = '__all__'


class IssueSerializer(serializers.ModelSerializer):
    class Meta:
        model = Issue
        fields = '__all__'
        read_only_fields = ('reported_by',)

    def validate_unit(self, value):
        if value.tenant != self.context['request'].user:
            raise serializers.ValidationError('You can only report issues for your own unit.')
        return value


class NoticeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notice
        fields = '__all__'