from django import forms
from .models import Property, Unit


class PropertyForm(forms.ModelForm):
    class Meta:
        model = Property
        exclude = ('landlord',)          # set automatically in the view


class UnitForm(forms.ModelForm):
    class Meta:
        model = Unit
        fields = '__all__'

    def __init__(self, *args, user=None, **kwargs):
        super().__init__(*args, **kwargs)
        if user:                         # landlords can only pick their own properties
            self.fields['property'].queryset = Property.objects.filter(landlord=user)
        if 'tenant' in self.fields:
            self.fields['tenant'].required = False