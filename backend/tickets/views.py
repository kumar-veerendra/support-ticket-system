from django.db.models import Count, Q, Avg, F
from django.db.models.functions import TruncDate
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import Ticket
from .serializers import TicketSerializer
from .llm import classify_ticket


@api_view(["GET", "POST"])
def ticket_list_create(request):
    if request.method == "GET":
        qs = Ticket.objects.all()

        category = request.query_params.get("category")
        priority = request.query_params.get("priority")
        status_filter = request.query_params.get("status")
        search = request.query_params.get("search")

        if category:
            qs = qs.filter(category=category)
        if priority:
            qs = qs.filter(priority=priority)
        if status_filter:
            qs = qs.filter(status=status_filter)
        if search:
            qs = qs.filter(
                Q(title__icontains=search) | Q(description__icontains=search)
            )

        serializer = TicketSerializer(qs, many=True)
        return Response(serializer.data)

    elif request.method == "POST":
        serializer = TicketSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(["PATCH"])
def ticket_detail(request, pk):
    try:
        ticket = Ticket.objects.get(pk=pk)
    except Ticket.DoesNotExist:
        return Response({"error": "Not found"}, status=status.HTTP_404_NOT_FOUND)

    serializer = TicketSerializer(ticket, data=request.data, partial=True)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(["GET"])
def ticket_stats(request):
    from django.db.models import ExpressionWrapper, fields
    from django.utils import timezone

    total = Ticket.objects.count()
    open_count = Ticket.objects.filter(status="open").count()

    # DB-level aggregation for breakdowns
    priority_qs = (
        Ticket.objects.values("priority")
        .annotate(count=Count("id"))
    )
    category_qs = (
        Ticket.objects.values("category")
        .annotate(count=Count("id"))
    )

    priority_breakdown = {row["priority"]: row["count"] for row in priority_qs}
    category_breakdown = {row["category"]: row["count"] for row in category_qs}

    # Ensure all keys present even if zero
    for p in ["low", "medium", "high", "critical"]:
        priority_breakdown.setdefault(p, 0)
    for c in ["billing", "technical", "account", "general"]:
        category_breakdown.setdefault(c, 0)

    # Avg tickets per day using DB-level date truncation + aggregation
    daily_counts = (
        Ticket.objects.annotate(day=TruncDate("created_at"))
        .values("day")
        .annotate(count=Count("id"))
    )
    if daily_counts:
        avg_per_day = round(
            sum(row["count"] for row in daily_counts) / len(daily_counts), 1
        )
    else:
        avg_per_day = 0.0

    return Response(
        {
            "total_tickets": total,
            "open_tickets": open_count,
            "avg_tickets_per_day": avg_per_day,
            "priority_breakdown": priority_breakdown,
            "category_breakdown": category_breakdown,
        }
    )


@api_view(["POST"])
def classify(request):
    description = request.data.get("description", "").strip()
    if not description:
        return Response(
            {"error": "description is required"}, status=status.HTTP_400_BAD_REQUEST
        )

    result = classify_ticket(description)
    return Response(result)
