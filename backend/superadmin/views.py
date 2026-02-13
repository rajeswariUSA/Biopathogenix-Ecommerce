from django.shortcuts import get_object_or_404
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.authentication import JWTAuthentication
from django.contrib.auth.hashers import make_password
from django.db import transaction
from django.db.models import Q
from django.utils.crypto import get_random_string
from .models import (
    UserProfile,
    ROLE_SUPERADMIN,
    ROLE_CUSTOMER,
)
from .tasks import send_welcome_email
from .serializers import UserSerializer, UserListSerializer
from .utils import send_otp, verify_otp
from google.oauth2 import id_token
from google.auth.transport import requests
from django.conf import settings
from .utils import EmailService
import logging
import os

logger = logging.getLogger(__name__)


def send_welcome_email_safe(email, context):
    """Send welcome email via Celery when configured, else send synchronously."""
    try:
        if getattr(settings, "CELERY_BROKER_URL", None):
            send_welcome_email.delay(email, context)
        else:
            send_welcome_email(email, context)
    except Exception as exc:
        logger.exception("Failed to send welcome email to %s: %s", email, exc)


def send_password_changed_email_safe(user):
    try:
        EmailService.send_html(
            [user.email],
            "Password changed successfully",
            "password_changed_email.html",
            {
                "first_name": user.first_name or "",
                "last_name": user.last_name or "",
            },
        )
    except Exception as exc:
        logger.exception("Failed to send password change email to %s: %s", user.email, exc)


class CustomerViews(APIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [AllowAny]

    def post(self, request):
        data = request.data.copy()

        # --- Normalize input ---
        if "email" in data and data["email"]:
            data["email"] = data["email"].lower().strip()

        # --- Bootstrap: create the first SuperAdmin (no auth required) ---
        if not UserProfile.objects.exists():
            serializer = UserSerializer(data=data, context={"request": request})
            if not serializer.is_valid():
                return Response({"status": "failure", "errors": serializer.errors}, status=400)

            generated_password = get_random_string(12)
            with transaction.atomic():
                user = serializer.save(role=ROLE_SUPERADMIN, is_active=True)
                user.set_password(generated_password)
                user.save()

            send_welcome_email_safe(
                user.email,
                {
                    "subject": "Welcome to BioPathogenix",
                    "first_name": user.first_name,
                    "last_name": user.last_name,
                    "email": user.email,
                    "password": generated_password,
                    "msg": "Your account has been created with a temporary password."
                },
            )

            return Response(
                {"status": "success", "msg": "SuperAdmin created. Password sent to email.", "data": UserSerializer(user).data},
                status=201,
            )

        # --- Subsequent creations (Public Signup for Customers) ---
        serializer = UserSerializer(data=data, context={"request": request})
        if not serializer.is_valid():
            return Response({"status": "failure", "errors": serializer.errors}, status=400)

        generated_password = get_random_string(12)
        with transaction.atomic():
            user = serializer.save(role=ROLE_CUSTOMER, is_active=True)
            user.set_password(generated_password)
            user.save()

        send_welcome_email_safe(
            user.email,
            {
                    "subject": "Welcome to BioPathogenix",
                "first_name": user.first_name,
                "last_name": user.last_name,
                "email": user.email,
                "password": generated_password,
                "msg": "Your registration is successful. You can log in with the password below."
            },
        )

        return Response(
            {"status": "success", "msg": "Registration successful. Please check your email for the password.", "data": UserSerializer(user).data},
            status=201,
        )


# -------------------------
# Login
# -------------------------
class LoginCustomer(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email")
        password = request.data.get("password")
        if not email or not password:
            return Response({"msg": "Email and password required"}, status=400)

        try:
            user = UserProfile.objects.get(email=email.lower())
        except UserProfile.DoesNotExist:
            return Response({"msg": "Invalid email"}, status=404)

        # check if active
        if not user.is_active:
            return Response({"msg": "You are not active user, please connect with admin"}, status=403)

        if not user.check_password(password):
            return Response({"msg": "Invalid password"}, status=401)

        refresh = RefreshToken.for_user(user)

        data = {
            "id": user.id,
            "email": user.email,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "role": user.role,
        }

        return Response(
            {
                "status": "success",
                "msg": f"{user.role} login successful",
                "data": data,
                "access_token": str(refresh.access_token),
                "refresh_token": str(refresh),
            },
            status=200,
        )

class CustomerManageViews(APIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]


    def get(self, request, id=None):
        current_user = request.user

        if id:
            user = get_object_or_404(UserProfile, id=id)
            return Response({"data": UserSerializer(user).data}, status=200)

        page = request.query_params.get("page", 1)
        size = request.query_params.get("page_size", 50)

        if current_user.role == ROLE_SUPERADMIN:
            users = UserProfile.objects.all()
        else:
            users = UserProfile.objects.filter(
                Q(created_by_superadmin=current_user) | Q(created_by_manager=current_user)
            )

        return Response({"data": UserListSerializer(users, many=True).data}, status=200)


    def patch(self, request, id):
        obj = get_object_or_404(UserProfile, id=id)
        serializer = UserSerializer(obj, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def delete(self, request, id):
        obj = get_object_or_404(UserProfile, id=id)
        obj.delete()
        return Response({"msg": "User deleted"})


# -------------------------
# OTP endpoints
# -------------------------
class OTPView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email")
        if not email:
            return Response({"error": "Email is required"}, status=400)
        ok, msg = send_otp(email)
        if not ok:
            return Response({"error": msg}, status=429)
        return Response({"message": msg}, status=200)


class VerifyOTP(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email")
        otp = request.data.get("otp")
        if not email or not otp:
            return Response({"error": "Email and OTP required"}, status=400)
        ok, msg = verify_otp(email, otp)
        if not ok:
            return Response({"error": msg}, status=400)
        return Response({"message": msg}, status=200)


class EmailTestView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        to_email = request.data.get("to")
        subject = request.data.get("subject", "SMTP Test")
        message = request.data.get("message", "This is a test email.")

        if not to_email:
            return Response({"error": "to is required"}, status=400)

        try:
            EmailService.send_plain([to_email], subject, message, settings.DEFAULT_FROM_EMAIL)
        except Exception as exc:
            logger.exception("SMTP test failed: %s", exc)
            return Response({"error": f"SMTP test failed: {exc}"}, status=500)

        return Response({"status": "sent", "to": to_email}, status=200)


# -------------------------
# Forgot password (via OTP)
# -------------------------
class ForgotPasswordAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email")
        password = request.data.get("password")
        confirm_password = request.data.get("confirm_password")
        otp = request.data.get("otp")

        if not all([email, password, confirm_password, otp]):
            return Response(
                {"error": "All fields are required: email, password, confirm_password, otp"}, status=400
            )

        if password != confirm_password:
            return Response({"error": "Passwords do not match"}, status=400)

        ok, msg = verify_otp(email, otp)
        if not ok:
            return Response({"error": msg}, status=400)

        try:
            user = UserProfile.objects.get(email=email.lower())
        except UserProfile.DoesNotExist:
            return Response({"error": "User not found"}, status=404)

        user.set_password(password)
        user.save(update_fields=["password"])
        send_password_changed_email_safe(user)
        return Response({"message": "Password reset successful"}, status=200)


class ChangePasswordAPIView(APIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]

    def post(self, request):
        current_password = request.data.get("current_password")
        new_password = request.data.get("new_password")
        confirm_password = request.data.get("confirm_password")

        if not all([current_password, new_password, confirm_password]):
            return Response(
                {"error": "Current password, new password, and confirm password are required"},
                status=400,
            )

        if new_password != confirm_password:
            return Response({"error": "Passwords do not match"}, status=400)

        user = request.user
        if not user.check_password(current_password):
            return Response({"error": "Current password is incorrect"}, status=400)

        user.set_password(new_password)
        user.save(update_fields=["password"])
        send_password_changed_email_safe(user)

        return Response({"message": "Password changed successfully"}, status=200)


# -------------------------
# Google Social Login
# -------------------------
class GoogleLoginAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        token = request.data.get('token')
        if not token:
            return Response({"error": "Token is required"}, status=400)

        try:
            # Verify the token
            GOOGLE_CLIENT_ID = os.getenv('GOOGLE_CLIENT_ID')
            idinfo = id_token.verify_oauth2_token(
                token, requests.Request(), GOOGLE_CLIENT_ID
            )

            # Get user info from Google
            email = idinfo.get('email')
            first_name = idinfo.get('given_name', '')
            last_name = idinfo.get('family_name', '')
            google_id = idinfo.get('sub')

            if not email:
                return Response({"error": "Email not found in token"}, status=400)

            # Check if user exists
            user, created = UserProfile.objects.get_or_create(
                email=email.lower(),
                defaults={
                    'first_name': first_name,
                    'last_name': last_name,
                    'role': ROLE_CUSTOMER,
                    'is_active': True,
                }
            )

            if created:
                # New user - set unusable password since they login via Google
                user.set_unusable_password()
                user.save()

                return Response({
                    "status": "success",
                    "message": "Account created successfully. You can log in now.",
                    "data": {"email": email, "requires_approval": False}
                }, status=201)

            # Existing user - check if active
            if not user.is_active:
                return Response({
                    "error": "Your account is pending approval. Please contact admin."
                }, status=403)

            # Generate JWT tokens
            refresh = RefreshToken.for_user(user)

            return Response({
                "status": "success",
                "message": "Login successful",
                "data": {
                    "id": user.id,
                    "email": user.email,
                    "first_name": user.first_name,
                    "last_name": user.last_name,
                    "role": user.role,
                },
                "access_token": str(refresh.access_token),
                "refresh_token": str(refresh),
            }, status=200)

        except ValueError as e:
            return Response({"error": f"Invalid token: {str(e)}"}, status=400)
        except Exception as e:
            return Response({"error": f"Authentication failed: {str(e)}"}, status=500)
