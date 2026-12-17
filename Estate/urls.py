"""
URL configuration for KejaYangu project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from Estate import api, views
from django.contrib.auth import views as auth_views
from django.urls import  path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

router = DefaultRouter()
router.register('properties', api.PropertyViewSet, basename='api-property')
router.register('units', api.UnitViewSet, basename='api-unit')
router.register('payments', api.PaymentViewSet, basename='api-payment')
router.register('issues', api.IssueViewSet, basename='api-issue')
router.register('notices', api.NoticeViewSet, basename='api-notice')
router.register('unit-requests', api.UnitRequestViewSet, basename='api-unit-request')

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include(router.urls)),
    path('index/',views.index, name='index'),
    path('login/',views.userlogin, name='login'),
    path('dashboard/',views.dashboard, name='dashboard'),
    path('issues/',views.issues, name='issues'),
    path('notices/',views.notices, name='notices'),
    path('request-landlord/', views.request_landlord, name='request_landlord'),
    path('landlord/', views.landlord, name='landlord'),
    path('payments/initiate/', views.initiate_mpesa_payment, name='initiate_mpesa_payment'),
    path('payments/', views.payments, name='payments'),
    path('logout/', auth_views.LogoutView.as_view(), name='logout'),
    path('api/login/', views.ApiLoginView.as_view(), name='api_login'),
    path('api/register/', views.api_register, name='api_register'),
    path('api/request-landlord/', views.api_request_landlord, name='api_request_landlord'),
    path('api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/me/', views.me, name='api_me'),

]
