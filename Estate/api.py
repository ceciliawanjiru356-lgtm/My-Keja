from django.contrib.auth.models import User
from django.db.models import Q
from rest_framework import viewsets, permissions, serializers
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from .models import Property, Unit, Payment, Issue, Notice, UnitRequest
from .serializers import PropertySerializer, PaymentSerializer, IssueSerializer


# ---------------------------------------------------------------------------
# Helpers / permissions
# ---------------------------------------------------------------------------
def user_is_landlord(user):
    """Matches how the Django pages decide who is a landlord (profile.role)."""
    if not user or not user.is_authenticated:
        return False
    if user.is_superuser or user.groups.filter(name='Landlords').exists():
        return True
    profile = getattr(user, 'profile', None)
    return bool(profile and profile.role == 'landlord')


class IsLandlordOrReadOnly(permissions.BasePermission):
    """Anyone logged in can read. Only landlords can create, edit or delete."""
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return user_is_landlord(request.user)


# ---------------------------------------------------------------------------
# Serializers
# ---------------------------------------------------------------------------
class UnitSerializer(serializers.ModelSerializer):
    property_name = serializers.CharField(source='property.name', read_only=True)
    location = serializers.CharField(source='property.location', read_only=True)
    tenant_name = serializers.SerializerMethodField()
    tenant_username = serializers.CharField(required=False, allow_null=True, allow_blank=True)

    class Meta:
        model = Unit
        fields = [
            'id', 'property', 'property_name', 'location', 'unit_number',
            'rent_amount', 'tenant', 'tenant_username', 'tenant_name',
        ]
        read_only_fields = ['tenant']

    def get_tenant_name(self, obj):
        if not obj.tenant:
            return ''
        return obj.tenant.get_full_name() or obj.tenant.username

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['tenant_username'] = instance.tenant.username if instance.tenant else ''
        return data

    def validate_property(self, prop):
        request = self.context.get('request')
        if request and prop.landlord_id != request.user.id:
            raise serializers.ValidationError('You can only add units to your own properties.')
        return prop

    def _find_tenant(self, username):
        username = (username or '').strip()
        if not username:
            return None
        try:
            return User.objects.get(username=username)
        except User.DoesNotExist:
            raise serializers.ValidationError(
                {'tenant_username': f"No user found with username '{username}'."}
            )

    def create(self, validated_data):
        username = validated_data.pop('tenant_username', None)
        validated_data['tenant'] = self._find_tenant(username)
        return super().create(validated_data)

    def update(self, instance, validated_data):
        if 'tenant_username' in validated_data:
            username = validated_data.pop('tenant_username')
            validated_data['tenant'] = self._find_tenant(username)
        return super().update(instance, validated_data)


class NoticeSerializer(serializers.ModelSerializer):
    property_name = serializers.CharField(source='property.name', read_only=True)
    posted_by_name = serializers.CharField(source='posted_by.username', read_only=True)

    class Meta:
        model = Notice
        fields = [
            'id', 'property', 'property_name', 'title', 'message',
            'posted_by_name', 'created_at',
        ]

    def validate_property(self, prop):
        request = self.context.get('request')
        if request and prop.landlord_id != request.user.id:
            raise serializers.ValidationError('You can only post notices for your own properties.')
        return prop


class UnitRequestSerializer(serializers.ModelSerializer):
    tenant_username = serializers.CharField(source='tenant.username', read_only=True)
    unit_number = serializers.CharField(source='unit.unit_number', read_only=True)
    property_name = serializers.CharField(source='unit.property.name', read_only=True)
    unit_label = serializers.SerializerMethodField()

    class Meta:
        model = UnitRequest
        fields = [
            'id', 'unit', 'unit_number', 'property_name', 'unit_label',
            'tenant', 'tenant_username', 'message', 'status', 'created_at',
        ]
        read_only_fields = ['tenant', 'status', 'created_at']

    def get_unit_label(self, obj):
        return f"{obj.unit.property.name} - {obj.unit.unit_number}"


# ---------------------------------------------------------------------------
# ViewSets
class UnitViewSet(viewsets.ModelViewSet):
    serializer_class = UnitSerializer
    permission_classes = [permissions.IsAuthenticated, IsLandlordOrReadOnly]

    def get_queryset(self):
        u = self.request.user
        # Landlords see units in their own properties OR any unit assigned to them as a tenant
        if user_is_landlord(u):
            return (
                Unit.objects
                .filter(Q(property__landlord=u) | Q(tenant=u))
                .select_related('property', 'tenant')
                .distinct()
            )

        # Tenants see their assigned unit(s) plus vacant units
        return (
            Unit.objects
            .filter(Q(tenant=u) | Q(tenant__isnull=True))
            .select_related('property', 'tenant')
            .distinct()
        )

    @action(detail=False, methods=['get'])
    def vacant(self, request):
        """All units with no tenant, for any logged-in user."""
        qs = (
            Unit.objects
            .filter(tenant__isnull=True)
            .select_related('property', 'tenant')
        )
        return Response(UnitSerializer(qs, many=True, context={'request': request}).data)


class PaymentViewSet(viewsets.ModelViewSet):
    serializer_class = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated, IsLandlordOrReadOnly]

    def get_queryset(self):
        u = self.request.user
        return (
            Payment.objects
            .filter(Q(unit__property__landlord=u) | Q(tenant=u))
            .distinct()
        )


class IssueViewSet(viewsets.ModelViewSet):
    serializer_class = IssueSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        u = self.request.user
        return Issue.objects.filter(Q(unit__property__landlord=u) | Q(reported_by=u)).distinct()

    def perform_create(self, serializer):
        serializer.save(reported_by=self.request.user)

    def perform_update(self, serializer):
        if not user_is_landlord(self.request.user):
            raise PermissionDenied('Only landlords can update an issue.')
        serializer.save()


class NoticeViewSet(viewsets.ModelViewSet):
    serializer_class = NoticeSerializer
    permission_classes = [permissions.IsAuthenticated, IsLandlordOrReadOnly]

    def get_queryset(self):
        user = self.request.user
        if user_is_landlord(user):
            props = Property.objects.filter(landlord=user)
        else:
            props = Property.objects.filter(unit__tenant=user).distinct()
        return (
            Notice.objects
            .filter(property__in=props)
            .select_related('property', 'posted_by')
            .order_by('-created_at')
        )

    def perform_create(self, serializer):
        serializer.save(posted_by=self.request.user)


class UnitRequestViewSet(viewsets.ModelViewSet):
    """Tenants can create & view their unit requests; landlords can approve/reject."""
    serializer_class = UnitRequestSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        u = self.request.user
        return (
            UnitRequest.objects
            .filter(Q(unit__property__landlord=u) | Q(tenant=u))
            .select_related('unit', 'unit__property', 'tenant')
            .order_by('-created_at')
        )

    def perform_create(self, serializer):
        unit = serializer.validated_data['unit']
        if unit.tenant_id is not None:
            raise ValidationError({'detail': 'This unit is already occupied.'})
        if UnitRequest.objects.filter(unit=unit, tenant=self.request.user, status='pending').exists():
            raise ValidationError({'detail': 'You already have a pending request for this unit.'})
        serializer.save(tenant=self.request.user)

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        req = self.get_object()
        if req.unit.property.landlord_id != request.user.id:
            raise PermissionDenied('Only the property landlord can approve this request.')
        if req.status != 'pending':
            return Response({'detail': 'This request was already handled.'}, status=400)
        if req.unit.tenant_id:
            return Response({'detail': 'This unit already has a tenant.'}, status=400)

        req.unit.tenant = req.tenant
        req.unit.save()

        req.status = 'approved'
        req.save()

        UnitRequest.objects.filter(unit=req.unit, status='pending').exclude(id=req.id).update(status='rejected')
        return Response({'detail': 'Unit request approved and tenant assigned.'})

    @action(detail=True, methods=['post'])
    def reject(self, request, pk=None):
        req = self.get_object()
        if req.unit.property.landlord_id != request.user.id:
            raise PermissionDenied('Only the property landlord can reject this request.')
        if req.status != 'pending':
            return Response({'detail': 'This request was already handled.'}, status=400)

        req.status = 'rejected'
        
class PropertyViewSet(viewsets.ModelViewSet):
    serializer_class = PropertySerializer
    permission_classes = [permissions.IsAuthenticated, IsLandlordOrReadOnly]

    def get_queryset(self):
        user = self.request.user
        # Landlords only see their own properties
        if user_is_landlord(user):
            return Property.objects.filter(landlord=user).distinct()
        # Tenants see properties where they rent a unit (or all properties if browsing)
        return Property.objects.filter(unit__tenant=user).distinct()

    def perform_create(self, serializer):
        serializer.save(landlord=self.request.user)

