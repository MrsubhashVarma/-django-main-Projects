from django.contrib import admin
from django.urls import path
from Backend import views

urlpatterns = [
    path('admin/', admin.site.urls),
    
    # Hotels Module
    path('hotels/', views.get_all_hotels, name='get_all_hotels'),
    path('hotels/add/', views.add_hotel, name='add_hotel'),
    path('hotels/update/<int:hotel_id>/', views.update_hotel, name='update_hotel'),
    path('hotels/delete/<int:hotel_id>/', views.delete_hotel, name='delete_hotel'),

    # Rooms Module
    path('rooms/', views.get_all_rooms, name='get_all_rooms'),
    path('rooms/add/', views.add_room, name='add_room'),
    path('rooms/update/<int:room_id>/', views.update_room, name='update_room'),
    path('rooms/delete/<int:room_id>/', views.delete_room, name='delete_room'),

    # Customers Module
    path('customers/', views.get_all_customers, name='get_all_customers'),
    path('customers/add/', views.add_customer, name='add_customer'),
    path('customers/update/<int:customer_id>/', views.update_customer, name='update_customer'),
    path('customers/delete/<int:customer_id>/', views.delete_customer, name='delete_customer'),

    # Bookings Module
    path('bookings/', views.get_all_bookings, name='get_all_bookings'),
    path('bookings/add/', views.add_booking, name='add_booking'),
    path('bookings/update/<int:booking_id>/', views.update_booking, name='update_booking'),
    path('bookings/delete/<int:booking_id>/', views.delete_booking, name='delete_booking'),

    # Payments Module
    path('payments/', views.get_all_payments, name='get_all_payments'),
    path('payments/add/', views.add_payment, name='add_payment'),
    path('payments/update/<int:payment_id>/', views.update_payment, name='update_payment'),
    path('payments/delete/<int:payment_id>/', views.delete_payment, name='delete_payment'),
    
    # Frontend HTML Pages
    path('', views.serve_html, name='serve_home'),
    path('<str:filename>.html', views.serve_html, name='serve_html'),
    path('<str:filename>', views.serve_static_root, name='serve_static_root'),
]
