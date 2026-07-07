from django.urls import path
from . import views

urlpatterns = [
    path('add/', views.create_patient),
    path('', views.list_patients),
    path('update/<int:id>/', views.update_patient),
    path('delete/<int:id>/', views.delete_patient),
]
