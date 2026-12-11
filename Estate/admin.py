from django.contrib import admin
from django.contrib.auth.models import Group

from .models import (
    Property,
    Unit,
    Payment,
    Issue,
    Notice,
    Profile,
    LandlordRequest,
)


admin.site.register(Property)
admin.site.register(Unit)
admin.site.register(Payment)
admin.site.register(Issue)
admin.site.register(Notice)


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'role', 'phone_number', 'id_number')
    list_filter = ('role',)
    list_editable = ('role',)  # Lets you change status to 'Approved Landlord' right from the list


@admin.register(LandlordRequest)
class LandlordRequestAdmin(admin.ModelAdmin):
    list_display = ('user', 'property_name', 'location', 'id_number', 'status', 'created_at')
    list_filter = ('status',)
    actions = ['approve', 'reject']

    @admin.action(description='Approve selected requests (make landlord)')
    def approve(self, request, queryset):
        group, _ = Group.objects.get_or_create(name='Landlords')
        for r in queryset:
            r.user.groups.add(group)
            r.status = 'approved'
            r.save()

    @admin.action(description='Reject selected requests')
    def reject(self, request, queryset):
        queryset.update(status='rejected')

    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)
        if obj.status == 'approved':
            profile = obj.user.profile
            profile.role = 'landlord'
            profile.id_number = obj.id_number
            profile.save()
            Property.objects.get_or_create(
                name=obj.property_name,
                location=obj.location,
                landlord=obj.user
            )



