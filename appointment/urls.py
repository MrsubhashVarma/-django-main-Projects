from django.urls import path
from . import views

urlpatterns = [
    path('add/', views.create_appointment),
    path('', views.list_appointments),
    path('update/<int:id>/', views.update_appointment),
    path('delete/<int:id>/', views.delete_appointment),
]
