from django.urls import path
from . import views

urlpatterns = [
    path('add/', views.create_doctor),
    path('', views.list_doctors),
    path('update/<int:id>/', views.update_doctor),
    path('delete/<int:id>/', views.delete_doctor),
]
