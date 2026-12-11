import base64
import requests
from datetime import datetime
from django.conf import settings

BASE = 'https://sandbox.safaricom.co.ke' if settings.MPESA_ENV == 'sandbox' else 'https://api.safaricom.co.ke'


def get_access_token():
    r = requests.get(
        f'{BASE}/oauth/v1/generate?grant_type=client_credentials',
        auth=(settings.MPESA_CONSUMER_KEY, settings.MPESA_CONSUMER_SECRET),
        timeout=30,
    )
    r.raise_for_status()
    return r.json()['access_token']


def format_phone(phone):
    phone = phone.replace(' ', '').replace('+', '')
    if phone.startswith('0'):
        phone = '254' + phone[1:]
    return phone


def stk_push(phone, amount, reference):
    timestamp = datetime.now().strftime('%Y%m%d%H%M%S')
    password = base64.b64encode(
        f'{settings.MPESA_SHORTCODE}{settings.MPESA_PASSKEY}{timestamp}'.encode()
    ).decode()

    payload = {
        'BusinessShortCode': settings.MPESA_SHORTCODE,
        'Password': password,
        'Timestamp': timestamp,
        'TransactionType': 'CustomerPayBillOnline',
        'Amount': int(amount),
        'PartyA': format_phone(phone),
        'PartyB': settings.MPESA_SHORTCODE,
        'PhoneNumber': format_phone(phone),
        'CallBackURL': settings.MPESA_CALLBACK_URL,
        'AccountReference': reference[:12],
        'TransactionDesc': 'Rent payment',
    }
    r = requests.post(
        f'{BASE}/mpesa/stkpush/v1/processrequest',
        json=payload,
        headers={'Authorization': f'Bearer {get_access_token()}'},
        timeout=30,
    )
    return r.json()