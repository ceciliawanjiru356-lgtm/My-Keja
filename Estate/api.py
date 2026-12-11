from django.db.models import Q
from rest_framework import viewsets, permissions
from .models import Property, Unit, Payment, Issue, Notice
from .serializers import (PropertySerializer, UnitSerializer, PaymentSerializer,
                          IssueSerializer, NoticeSerializer)
from .views import is_landlord


class IsLandlordOrReadOnly(permissions.BasePermission):
    """Anyone logged in can read. Only landlords can create, edit or delete."""
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return is_landlord(request.user)


class PropertyViewSet(viewsets.ModelViewSet):
    serializer_class = PropertySerializer
    permission_classes = [permissions.IsAuthenticated, IsLandlordOrReadOnly]

    def get_queryset(self):
        return Property.objects.filter(landlord=self.request.user)

    def perform_create(self, serializer):
        serializer.save(landlord=self.request.user)


class UnitViewSet(viewsets.ModelViewSet):
    serializer_class = UnitSerializer
    permission_classes = [permissions.IsAuthenticated, IsLandlordOrReadOnly]

    def get_queryset(self):
        u = self.request.user
        return Unit.objects.filter(Q(property__landlord=u) | Q(tenant=u)).distinct()


class PaymentViewSet(viewsets.ModelViewSet):
    serializer_class = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated, IsLandlordOrReadOnly]

    def get_queryset(self):
        u = self.request.user
        return Payment.objects.filter(Q(unit__property__landlord=u) | Q(tenant=u)).distinct()


class IssueViewSet(viewsets.ModelViewSet):
    serializer_class = IssueSerializer

    def get_queryset(self):
        u = self.request.user
        return Issue.objects.filter(Q(unit__property__landlord=u) | Q(reported_by=u)).distinct()

    def perform_create(self, serializer):
        serializer.save(reported_by=self.request.user)


class NoticeViewSet(viewsets.ModelViewSet):
    serializer_class = NoticeSerializer
    queryset = Notice.objects.order_by('-created_at')
    permission_classes = [permissions.IsAuthenticated, IsLandlordOrReadOnly]