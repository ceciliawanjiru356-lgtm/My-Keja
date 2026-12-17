import re

from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.db.models import Sum
from django.contrib.auth.decorators import login_required
from django.template.backends import django
from .models import Property, Unit, Payment, Issue, Notice, Profile, LandlordRequest
from django.contrib.auth import authenticate, login
from django.contrib.auth.forms import UserCreationForm
import re
from django.contrib import messages
import json
from datetime import date
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST
from . import mpesa
from django.contrib.auth.models import Group 
from django.contrib import messages
from .models import Property, Notice 
from django.contrib.auth.models import User
from .models import Unit, UnitRequest
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import permissions

# Create your views here.

def index(request):
    if request.method == 'POST':
        form = UserCreationForm(request.POST)
        email = request.POST.get('email', '').strip()
        phone = request.POST.get('phone', '').replace(' ', '')

        phone_ok = re.fullmatch(r'(\+254|0)[17]\d{8}', phone)
        if not phone_ok:
            messages.error(request, 'Enter a valid Kenyan phone number, e.g. 0712345678 or +254712345678.')

        if form.is_valid() and phone_ok:
            user = form.save()
            user.email = email
            user.save()
            Profile.objects.create(user=user, phone=phone)
            login(request, user)
            return redirect('dashboard')
        else:
            print("ERRORS:", form.errors, "PHONE OK:", bool(phone_ok))
    else:
        form = UserCreationForm()

    return render(request, 'index.html', {'form': form})

def issues(request):
    return render(request, 'issues.html')
def landlord(request):
    return render(request, 'landlord.html')

def payments(request):
    return render(request, 'payments.html')

@login_required
def notices(request):
    role = request.user.profile.role

    if request.method == 'POST':
        if role != 'landlord':
            messages.error(request, "Only approved landlords can post notices.")
            return redirect('notices')

        prop = get_object_or_404(Property, id=request.POST.get('property_id'), landlord=request.user)
        Notice.objects.create(
            property=prop,
            title=request.POST.get('title'),
            message=request.POST.get('message'),
            posted_by=request.user
        )
        messages.success(request, "Notice posted!")
        return redirect('notices')

    if role == 'landlord':
        properties = Property.objects.filter(landlord=request.user)
        all_notices = Notice.objects.filter(property__in=properties).order_by('-created_at')
    else:
        properties = Property.objects.filter(unit__tenant=request.user).distinct()
        all_notices = Notice.objects.filter(property__in=properties).order_by('-created_at')

    return render(request, 'notices.html', {
        'notices': all_notices,
        'properties': properties,
    })

def is_landlord(user):
    return user.is_superuser or user.groups.filter(name='Landlords').exists()


from django.shortcuts import render, redirect
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from .models import LandlordRequest

@login_required
def request_landlord(request):
    profile = request.user.profile

    # If already an approved landlord, send straight to landlord dashboard
    if profile.role == 'landlord':
        return redirect('landlord')

    # Check if they already have a pending request
    existing_request = LandlordRequest.objects.filter(user=request.user, status='pending').first()

    if request.method == 'POST':
        if existing_request:
            messages.warning(request, "You already have a pending landlord request under review.")
            return redirect('dashboard')

        id_number = request.POST.get('id_number', '').strip()
        phone_number = request.POST.get('phone_number', '').strip()
        property_name = request.POST.get('property_name', '').strip()
        location = request.POST.get('location', '').strip()
        message = request.POST.get('message', '').strip()

        # 1. Create the LandlordRequest record for Admin to review
        LandlordRequest.objects.create(
            user=request.user,
            id_number=id_number,
            property_name=property_name,
            location=location,
            message=message,
            status='pending'
        )

        # 2. Update the user's Profile to pending
        profile.role = 'pending'
        profile.id_number = id_number
        if phone_number:
            profile.phone_number = phone_number
        profile.save()

        messages.success(request, "Your landlord request has been submitted! Waiting for Admin approval.")
        return redirect('dashboard')

    return render(request, 'request_landlord.html', {
        'existing_request': existing_request,
        'profile': profile,
    })

@login_required
def dashboard(request):
    if request.user.profile.role == 'landlord' and request.GET.get('view') != 'tenant':
        return redirect('landlord')

    # Tenant requesting a vacant unit
    if request.method == 'POST' and 'request_unit' in request.POST:
        unit = get_object_or_404(Unit, id=request.POST.get('unit_id'), tenant__isnull=True)

        already_requested = UnitRequest.objects.filter(
            unit=unit, tenant=request.user, status='pending'
        ).exists()
        if already_requested:
            messages.warning(request, "You already have a pending request for this unit.")
        else:
            UnitRequest.objects.create(
                unit=unit,
                tenant=request.user,
                message=request.POST.get('message', '')
            )
            messages.success(request, f"Request sent for {unit}! Waiting for landlord approval.")
        return redirect('dashboard')

    my_unit = Unit.objects.filter(tenant=request.user).select_related('property').first()
    vacant_units = Unit.objects.filter(tenant__isnull=True).select_related('property')
    my_requests = (
        UnitRequest.objects.filter(tenant=request.user)
        .select_related('unit', 'unit__property')
        .order_by('-created_at')
    )
    payments = Payment.objects.filter(tenant=request.user).order_by('-id')[:5]
    issues_qs = Issue.objects.filter(reported_by=request.user)
    notices = (
        Notice.objects.filter(property__unit__tenant=request.user)
        .distinct().order_by('-created_at')[:5]
    )

    return render(request, 'dashboard.html', {
        'unit': my_unit,
        'vacant_units': vacant_units,
        'my_requests': my_requests,
        'payments': payments,
        'latest_payment': payments[0] if payments else None,
        'issues': issues_qs,
        'notices': notices,
        'is_landlord': request.user.profile.role == 'landlord',
    })


@login_required
def issues(request):
    role = request.user.profile.role

    if request.method == 'POST':
        # Tenant creating a new issue
        if 'create_issue' in request.POST and role == 'tenant':
            unit = get_object_or_404(Unit, id=request.POST.get('unit_id'), tenant=request.user)
            Issue.objects.create(
                unit=unit,
                reported_by=request.user,
                title=request.POST.get('title'),
                description=request.POST.get('description')
            )
            messages.success(request, "Maintenance issue reported!")
            return redirect('issues')

        # Landlord updating issue status
        elif 'update_status' in request.POST and role == 'landlord':
            issue = get_object_or_404(Issue, id=request.POST.get('issue_id'), unit__property__landlord=request.user)
            issue.status = request.POST.get('status')
            issue.save()
            messages.success(request, "Issue status updated!")
            return redirect('issues')

    if role == 'landlord':
        issues = Issue.objects.filter(unit__property__landlord=request.user).order_by('-created_at')
        my_units = None
    else:
        issues = Issue.objects.filter(reported_by=request.user).order_by('-created_at')
        my_units = Unit.objects.filter(tenant=request.user)

    return render(request, 'issues.html', {
        'issues': issues,
        'units': my_units
    })

def userlogin(request):
    if request.method == 'POST':
        username = request.POST.get('username')
        password = request.POST.get('password')

        user = authenticate(
            request,
            username=username,
            password=password
        )

        if user is not None:
            login(request, user)
            return redirect('dashboard')

        else:
            return render(request, 'login.html', {
                'error': 'Invalid username or password'
            })

    return render(request, 'login.html')

@login_required
def landlord(request):
    if request.user.profile.role != 'landlord':
        messages.error(request, "Access denied. Approved landlords only.")
        return redirect('dashboard')

    # Optional: Handle adding a new unit or assigning a tenant directly from the dashboard
    if request.method == 'POST':
        if 'add_unit' in request.POST:
            prop = get_object_or_404(Property, id=request.POST.get('property_id'), landlord=request.user)
            tenant_username = request.POST.get('tenant_username', '').strip()
            tenant_user = User.objects.filter(username=tenant_username).first() if tenant_username else None

            Unit.objects.create(
                property=prop,
                unit_number=request.POST.get('unit_number'),
                rent_amount=request.POST.get('rent_amount'),
                tenant=tenant_user
            )
            messages.success(request, "Unit added successfully!")
            return redirect('landlord')

        elif 'assign_tenant' in request.POST:
            unit = get_object_or_404(Unit, id=request.POST.get('unit_id'), property__landlord=request.user)
            tenant_username = request.POST.get('tenant_username', '').strip()
            if tenant_username:
                tenant_user = User.objects.filter(username=tenant_username).first()
                if not tenant_user:
                    messages.error(request, f"No user found with username '{tenant_username}'.")
                    return redirect('landlord')
                unit.tenant = tenant_user
            else:
                unit.tenant = None  # Vacate unit
            unit.save()
            messages.success(request, f"Unit {unit.unit_number} updated!")
            return redirect('landlord')

    properties = Property.objects.filter(landlord=request.user)
    units = Unit.objects.filter(property__in=properties).select_related('property', 'tenant')

    occupied = units.filter(tenant__isnull=False).count()
    vacant = units.filter(tenant__isnull=True).count()

    # Financial calculations
    expected = units.filter(tenant__isnull=False).aggregate(total=Sum('rent_amount'))['total'] or 0
    all_payments = Payment.objects.filter(unit__in=units)
    collected = all_payments.filter(status='paid').aggregate(total=Sum('amount'))['total'] or 0
    pending = all_payments.filter(status='pending').aggregate(total=Sum('amount'))['total'] or 0

    rate = round((collected / expected) * 100) if expected > 0 else 0

    recent_payments = all_payments.select_related('unit', 'tenant').order_by('-date')[:5]
    open_issues = Issue.objects.filter(unit__in=units).exclude(status='resolved').select_related('unit', 'reported_by').order_by('-created_at')

    return render(request, 'landlord.html', {
        'properties': properties,
        'units': units,
        'occupied': occupied,
        'vacant': vacant,
        'expected': expected,
        'collected': collected,
        'pending': pending,
        'rate': rate,
        'recent_payments': recent_payments,
        'open_issues': open_issues,
    })

    
@login_required(login_url='login')
@require_POST
def initiate_mpesa_payment(request):
    unit = Unit.objects.filter(tenant=request.user).first()
    if not unit:
        messages.error(request, 'You are not assigned to a unit.')
        return redirect('payments')

    phone = request.POST.get('phone') or request.user.profile.phone
    payment = Payment.objects.create(
        unit=unit,
        tenant=request.user,
        amount=unit.rent_amount,
        status='pending',
        date=date.today(),
        month=date.today().strftime('%B %Y'),
    )
    try:
        result = mpesa.stk_push(phone, unit.rent_amount, f'Unit{unit.unit_number}')
        print("MPESA RESPONSE:", result)
    except Exception as e:
        print("MPESA ERROR:", repr(e))
        payment.status = 'failed'
        payment.save()
        messages.error(request, f'M-Pesa Error: {e}')
        return redirect('payments')

    if str(result.get('ResponseCode')) == '0':
        payment.checkout_request_id = result['CheckoutRequestID']
        payment.save()
        messages.success(request, 'Check your phone and enter your M-Pesa PIN.')
    else:
        payment.status = 'failed'
        payment.save()
        messages.error(request, result.get('errorMessage', 'Payment request failed.'))
    return redirect('payments')


@csrf_exempt
def mpesa_callback(request):
    try:
        cb = json.loads(request.body)['Body']['stkCallback']
        payment = Payment.objects.get(
            checkout_request_id=cb['CheckoutRequestID'], status='pending'
        )
    except Exception:
        return JsonResponse({'ResultCode': 0, 'ResultDesc': 'Accepted'})

    if cb['ResultCode'] == 0:
        items = {i['Name']: i.get('Value') for i in cb['CallbackMetadata']['Item']}
        payment.status = 'paid'
        payment.mpesa_receipt = items.get('MpesaReceiptNumber', '')
    else:
        payment.status = 'failed'
    payment.save()
    return JsonResponse({'ResultCode': 0, 'ResultDesc': 'Accepted'})

@login_required(login_url='login')
def payments(request):
    if is_landlord(request.user):
        items = Payment.objects.filter(unit__property__landlord=request.user)
    else:
        items = Payment.objects.filter(tenant=request.user)
    items = items.select_related('unit', 'tenant').order_by('-date')
    return render(request, 'payments.html', {'payments': items})

class LoginSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        data['role'] = self.user.profile.role  # 'landlord', 'tenant' or 'pending'
        return data

class ApiLoginView(TokenObtainPairView):
    serializer_class = LoginSerializer

from rest_framework.decorators import api_view
from rest_framework.response import Response

@api_view(['GET'])
def me(request):
    profile = getattr(request.user, 'profile', None)
    return Response({
        'username': request.user.username,
        'first_name': request.user.first_name,
        'role': profile.role if profile else 'tenant',
    })
    
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def me(request):
    profile = getattr(request.user, 'profile', None)
    unit = Unit.objects.filter(tenant=request.user).first()
    phone = ''
    if profile:
        phone = getattr(profile, 'phone', '') or getattr(profile, 'phone_number', '')

    return Response({
        'id': request.user.id,
        'username': request.user.username,
        'first_name': request.user.first_name,
        'email': request.user.email,
        'role': getattr(profile, 'role', 'tenant') if profile else 'tenant',
        'phone': phone,
        'unit_id': unit.id if unit else None,
        'unit_number': unit.unit_number if unit else None,
    })


from rest_framework.permissions import AllowAny
from rest_framework_simplejwt.tokens import RefreshToken


@api_view(['POST'])
@permission_classes([AllowAny])
def api_register(request):
    data = request.data
    form = UserCreationForm({
        'username': data.get('username'),
        'password1': data.get('password1'),
        'password2': data.get('password2'),
    })
    email = (data.get('email') or '').strip()
    phone = (data.get('phone') or '').replace(' ', '')

    errors = {}
    if not re.fullmatch(r'(\+254|0)[17]\d{8}', phone):
        errors['phone'] = ['Enter a valid Kenyan phone number, e.g. 0712345678 or +254712345678.']
    if not form.is_valid():
        errors.update({k: [str(e) for e in v] for k, v in form.errors.items()})
    if errors:
        return Response(errors, status=400)

    user = form.save()
    user.email = email
    user.save()
    Profile.objects.update_or_create(user=user, defaults={'phone': phone})

    refresh = RefreshToken.for_user(user)
    profile = getattr(user, 'profile', None)
    return Response({
        'access': str(refresh.access_token),
        'refresh': str(refresh),
        'role': profile.role if profile else 'tenant',
        'username': user.username,
        'first_name': user.first_name,
    }, status=201)

@api_view(['GET', 'POST'])
@permission_classes([permissions.IsAuthenticated])
def api_request_landlord(request):
    profile = request.user.profile
    pending = LandlordRequest.objects.filter(user=request.user, status='pending').first()

    if request.method == 'GET':
        return Response({
            'role': profile.role,
            'pending': bool(pending),
            'property_name': pending.property_name if pending else '',
            'location': pending.location if pending else '',
        })

    if profile.role == 'landlord':
        return Response({'detail': 'You are already an approved landlord.'}, status=400)
    if pending:
        return Response({'detail': 'You already have a pending request.'}, status=400)

    d = request.data
    LandlordRequest.objects.create(
        user=request.user,
        id_number=(d.get('id_number') or '').strip(),
        property_name=(d.get('property_name') or '').strip(),
        location=(d.get('location') or '').strip(),
        message=(d.get('message') or '').strip(),
        status='pending',
    )
    profile.role = 'pending'
    profile.id_number = (d.get('id_number') or '').strip()
    profile.save()
    return Response({'detail': 'Request submitted.'}, status=201)

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def api_request_landlord(request):
    profile, _ = Profile.objects.get_or_create(user=request.user)
    pending = LandlordRequest.objects.filter(user=request.user, status='pending').first()

    def fmt(req):
        created = getattr(req, 'created_at', None)
        return created.strftime('%d %b %Y') if created else ''

    if request.method == 'GET':
        return Response({
            'role': profile.role,
            'pending': bool(pending),
            'property_name': pending.property_name if pending else '',
            'location': pending.location if pending else '',
            'created_at': fmt(pending) if pending else '',
        })

    if profile.role == 'landlord':
        return Response({'detail': 'You are already an approved landlord.'}, status=400)
    if pending:
        return Response({'detail': 'You already have a pending request.'}, status=400)

    d = request.data
    id_number = (d.get('id_number') or '').strip()
    phone = (d.get('phone_number') or '').replace(' ', '')
    if not re.fullmatch(r'(\+254|0)[17]\d{8}', phone):
        return Response({'phone_number': ['Enter a valid Kenyan phone number.']}, status=400)

    req = LandlordRequest.objects.create(
        user=request.user,
        id_number=id_number,
        property_name=(d.get('property_name') or '').strip(),
        location=(d.get('location') or '').strip(),
        message=(d.get('message') or '').strip(),
        status='pending',
    )
    profile.role = 'pending'
    profile.id_number = id_number
    profile.phone = phone
    profile.save()
    return Response({'detail': 'Request submitted.', 'created_at': fmt(req)}, status=201)