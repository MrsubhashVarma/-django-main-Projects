import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from Backend.db import (
    hotels_collection,
    rooms_collection,
    customers_collection,
    bookings_collection,
    payments_collection,
    IS_MOCK_MODE
)

def add_db_mode_header(response):
    response['X-Database-Mode'] = 'Mock-JSON' if IS_MOCK_MODE else 'MongoDB-Atlas'
    return response

# ==========================================
# 1. HOTEL MANAGEMENT APIS
# ==========================================

@csrf_exempt
def get_all_hotels(request):
    """GET /hotels/ - View all hotels"""
    if request.method != 'GET':
        return add_db_mode_header(JsonResponse({'error': 'Method not allowed. Use GET.'}, status=405))
    try:
        hotels = list(hotels_collection.find())
        for h in hotels:
            h['id'] = str(h['_id'])
            del h['_id']
        return add_db_mode_header(JsonResponse(hotels, safe=False))
    except Exception as e:
        return add_db_mode_header(JsonResponse({'error': str(e)}, status=500))

@csrf_exempt
def add_hotel(request):
    """POST /hotels/add/ - Add a hotel"""
    if request.method != 'POST':
        return add_db_mode_header(JsonResponse({'error': 'Method not allowed. Use POST.'}, status=405))
    try:
        data = json.loads(request.body)
        hotel_id = data.get('hotel_id')
        hotel_name = data.get('hotel_name')
        location = data.get('location')
        city = data.get('city')
        rating = data.get('rating')
        contact = data.get('contact')
        email = data.get('email')

        if not all([hotel_id, hotel_name, location, city, rating is not None, contact, email]):
            return add_db_mode_header(JsonResponse({'error': 'All fields are required.'}, status=400))

        try:
            hotel_id = int(hotel_id)
            rating = float(rating)
        except ValueError:
            return add_db_mode_header(JsonResponse({'error': 'hotel_id must be integer, rating must be float.'}, status=400))

        if hotel_id <= 0:
            return add_db_mode_header(JsonResponse({'error': 'hotel_id must be a positive integer.'}, status=400))
        if rating < 0 or rating > 5:
            return add_db_mode_header(JsonResponse({'error': 'rating must be between 0 and 5.'}, status=400))

        # Check uniqueness
        if hotels_collection.find_one({'hotel_id': hotel_id}):
            return add_db_mode_header(JsonResponse({'error': f'Hotel with ID {hotel_id} already exists.'}, status=400))

        new_hotel = {
            'hotel_id': hotel_id,
            'hotel_name': hotel_name.strip(),
            'location': location.strip(),
            'city': city.strip(),
            'rating': rating,
            'contact': contact.strip(),
            'email': email.strip()
        }
        res = hotels_collection.insert_one(new_hotel)
        new_hotel['id'] = str(res.inserted_id)
        if '_id' in new_hotel:
            del new_hotel['_id']
        return add_db_mode_header(JsonResponse(new_hotel, status=201))
    except json.JSONDecodeError:
        return add_db_mode_header(JsonResponse({'error': 'Invalid JSON body.'}, status=400))
    except Exception as e:
        return add_db_mode_header(JsonResponse({'error': str(e)}, status=500))

@csrf_exempt
def update_hotel(request, hotel_id):
    """PUT /hotels/update/<hotel_id>/ - Update a hotel"""
    if request.method != 'PUT':
        return add_db_mode_header(JsonResponse({'error': 'Method not allowed. Use PUT.'}, status=405))
    try:
        try:
            hotel_id = int(hotel_id)
        except ValueError:
            return add_db_mode_header(JsonResponse({'error': 'Invalid hotel_id format.'}, status=400))

        existing = hotels_collection.find_one({'hotel_id': hotel_id})
        if not existing:
            return add_db_mode_header(JsonResponse({'error': f'Hotel with ID {hotel_id} not found.'}, status=404))

        data = json.loads(request.body)
        update_fields = {}
        if 'hotel_name' in data:
            update_fields['hotel_name'] = data['hotel_name'].strip()
        if 'location' in data:
            update_fields['location'] = data['location'].strip()
        if 'city' in data:
            update_fields['city'] = data['city'].strip()
        if 'rating' in data:
            try:
                r = float(data['rating'])
                if r < 0 or r > 5:
                    return add_db_mode_header(JsonResponse({'error': 'rating must be between 0 and 5.'}, status=400))
                update_fields['rating'] = r
            except ValueError:
                return add_db_mode_header(JsonResponse({'error': 'rating must be float.'}, status=400))
        if 'contact' in data:
            update_fields['contact'] = data['contact'].strip()
        if 'email' in data:
            update_fields['email'] = data['email'].strip()

        if not update_fields:
            return add_db_mode_header(JsonResponse({'error': 'No update fields provided.'}, status=400))

        hotels_collection.update_one({'hotel_id': hotel_id}, {'$set': update_fields})
        updated = hotels_collection.find_one({'hotel_id': hotel_id})
        updated['id'] = str(updated['_id'])
        del updated['_id']
        return add_db_mode_header(JsonResponse(updated))
    except json.JSONDecodeError:
        return add_db_mode_header(JsonResponse({'error': 'Invalid JSON body.'}, status=400))
    except Exception as e:
        return add_db_mode_header(JsonResponse({'error': str(e)}, status=500))

@csrf_exempt
def delete_hotel(request, hotel_id):
    """DELETE /hotels/delete/<hotel_id>/ - Delete a hotel"""
    if request.method != 'DELETE':
        return add_db_mode_header(JsonResponse({'error': 'Method not allowed. Use DELETE.'}, status=405))
    try:
        try:
            hotel_id = int(hotel_id)
        except ValueError:
            return add_db_mode_header(JsonResponse({'error': 'Invalid hotel_id format.'}, status=400))

        existing = hotels_collection.find_one({'hotel_id': hotel_id})
        if not existing:
            return add_db_mode_header(JsonResponse({'error': f'Hotel with ID {hotel_id} not found.'}, status=404))

        hotels_collection.delete_one({'hotel_id': hotel_id})
        return add_db_mode_header(JsonResponse({'message': f'Hotel with ID {hotel_id} deleted successfully.'}))
    except Exception as e:
        return add_db_mode_header(JsonResponse({'error': str(e)}, status=500))


# ==========================================
# 2. ROOM MANAGEMENT APIS
# ==========================================

@csrf_exempt
def get_all_rooms(request):
    """GET /rooms/ - View all rooms"""
    if request.method != 'GET':
        return add_db_mode_header(JsonResponse({'error': 'Method not allowed. Use GET.'}, status=405))
    try:
        rooms = list(rooms_collection.find())
        for r in rooms:
            r['id'] = str(r['_id'])
            del r['_id']
        return add_db_mode_header(JsonResponse(rooms, safe=False))
    except Exception as e:
        return add_db_mode_header(JsonResponse({'error': str(e)}, status=500))

@csrf_exempt
def add_room(request):
    """POST /rooms/add/ - Add a room"""
    if request.method != 'POST':
        return add_db_mode_header(JsonResponse({'error': 'Method not allowed. Use POST.'}, status=405))
    try:
        data = json.loads(request.body)
        room_id = data.get('room_id')
        hotel_name = data.get('hotel_name')
        room_number = data.get('room_number')
        room_type = data.get('room_type')
        price = data.get('price')
        capacity = data.get('capacity')
        status = data.get('status', 'Available')

        if not all([room_id, hotel_name, room_number, room_type, price is not None, capacity is not None]):
            return add_db_mode_header(JsonResponse({'error': 'All fields are required.'}, status=400))

        try:
            room_id = int(room_id)
            room_number = int(room_number)
            price = float(price)
            capacity = int(capacity)
        except ValueError:
            return add_db_mode_header(JsonResponse({'error': 'room_id, room_number, capacity must be integer. price must be float.'}, status=400))

        if room_id <= 0 or room_number <= 0 or price < 0 or capacity <= 0:
            return add_db_mode_header(JsonResponse({'error': 'Values must be positive.'}, status=400))
        if status not in ['Available', 'Booked']:
            return add_db_mode_header(JsonResponse({'error': 'Status must be Available or Booked.'}, status=400))

        # Check room_id uniqueness
        if rooms_collection.find_one({'room_id': room_id}):
            return add_db_mode_header(JsonResponse({'error': f'Room with ID {room_id} already exists.'}, status=400))
            
        # Check if room already exists in this hotel
        if rooms_collection.find_one({'hotel_name': hotel_name, 'room_number': room_number}):
            return add_db_mode_header(JsonResponse({'error': f'Room {room_number} already exists in hotel {hotel_name}.'}, status=400))

        new_room = {
            'room_id': room_id,
            'hotel_name': hotel_name.strip(),
            'room_number': room_number,
            'room_type': room_type.strip(),
            'price': price,
            'capacity': capacity,
            'status': status
        }
        res = rooms_collection.insert_one(new_room)
        new_room['id'] = str(res.inserted_id)
        if '_id' in new_room:
            del new_room['_id']
        return add_db_mode_header(JsonResponse(new_room, status=201))
    except json.JSONDecodeError:
        return add_db_mode_header(JsonResponse({'error': 'Invalid JSON body.'}, status=400))
    except Exception as e:
        return add_db_mode_header(JsonResponse({'error': str(e)}, status=500))

@csrf_exempt
def update_room(request, room_id):
    """PUT /rooms/update/<room_id>/ - Update a room"""
    if request.method != 'PUT':
        return add_db_mode_header(JsonResponse({'error': 'Method not allowed. Use PUT.'}, status=405))
    try:
        try:
            room_id = int(room_id)
        except ValueError:
            return add_db_mode_header(JsonResponse({'error': 'Invalid room_id format.'}, status=400))

        existing = rooms_collection.find_one({'room_id': room_id})
        if not existing:
            return add_db_mode_header(JsonResponse({'error': f'Room with ID {room_id} not found.'}, status=404))

        data = json.loads(request.body)
        update_fields = {}
        if 'hotel_name' in data:
            update_fields['hotel_name'] = data['hotel_name'].strip()
        if 'room_number' in data:
            try:
                update_fields['room_number'] = int(data['room_number'])
            except ValueError:
                return add_db_mode_header(JsonResponse({'error': 'room_number must be integer.'}, status=400))
        if 'room_type' in data:
            update_fields['room_type'] = data['room_type'].strip()
        if 'price' in data:
            try:
                update_fields['price'] = float(data['price'])
            except ValueError:
                return add_db_mode_header(JsonResponse({'error': 'price must be a float.'}, status=400))
        if 'capacity' in data:
            try:
                update_fields['capacity'] = int(data['capacity'])
            except ValueError:
                return add_db_mode_header(JsonResponse({'error': 'capacity must be integer.'}, status=400))
        if 'status' in data:
            if data['status'] not in ['Available', 'Booked']:
                return add_db_mode_header(JsonResponse({'error': 'status must be Available or Booked.'}, status=400))
            update_fields['status'] = data['status']

        if not update_fields:
            return add_db_mode_header(JsonResponse({'error': 'No update fields provided.'}, status=400))

        # If hotel_name or room_number changed, check uniqueness of the combo
        check_hotel = update_fields.get('hotel_name', existing['hotel_name'])
        check_num = update_fields.get('room_number', existing['room_number'])
        if check_hotel != existing['hotel_name'] or check_num != existing['room_number']:
            if rooms_collection.find_one({'hotel_name': check_hotel, 'room_number': check_num}):
                return add_db_mode_header(JsonResponse({'error': f'Room {check_num} already exists in hotel {check_hotel}.'}, status=400))

        rooms_collection.update_one({'room_id': room_id}, {'$set': update_fields})
        updated = rooms_collection.find_one({'room_id': room_id})
        updated['id'] = str(updated['_id'])
        del updated['_id']
        return add_db_mode_header(JsonResponse(updated))
    except json.JSONDecodeError:
        return add_db_mode_header(JsonResponse({'error': 'Invalid JSON body.'}, status=400))
    except Exception as e:
        return add_db_mode_header(JsonResponse({'error': str(e)}, status=500))

@csrf_exempt
def delete_room(request, room_id):
    """DELETE /rooms/delete/<room_id>/ - Delete a room"""
    if request.method != 'DELETE':
        return add_db_mode_header(JsonResponse({'error': 'Method not allowed. Use DELETE.'}, status=405))
    try:
        try:
            room_id = int(room_id)
        except ValueError:
            return add_db_mode_header(JsonResponse({'error': 'Invalid room_id format.'}, status=400))

        existing = rooms_collection.find_one({'room_id': room_id})
        if not existing:
            return add_db_mode_header(JsonResponse({'error': f'Room with ID {room_id} not found.'}, status=404))

        rooms_collection.delete_one({'room_id': room_id})
        return add_db_mode_header(JsonResponse({'message': f'Room with ID {room_id} deleted successfully.'}))
    except Exception as e:
        return add_db_mode_header(JsonResponse({'error': str(e)}, status=500))


# ==========================================
# 3. CUSTOMER MANAGEMENT APIS
# ==========================================

@csrf_exempt
def get_all_customers(request):
    """GET /customers/ - View all customers"""
    if request.method != 'GET':
        return add_db_mode_header(JsonResponse({'error': 'Method not allowed. Use GET.'}, status=405))
    try:
        customers = list(customers_collection.find())
        for c in customers:
            c['id'] = str(c['_id'])
            del c['_id']
        return add_db_mode_header(JsonResponse(customers, safe=False))
    except Exception as e:
        return add_db_mode_header(JsonResponse({'error': str(e)}, status=500))

@csrf_exempt
def add_customer(request):
    """POST /customers/add/ - Register customer"""
    if request.method != 'POST':
        return add_db_mode_header(JsonResponse({'error': 'Method not allowed. Use POST.'}, status=405))
    try:
        data = json.loads(request.body)
        customer_id = data.get('customer_id')
        full_name = data.get('full_name')
        email = data.get('email')
        phone = data.get('phone')
        city = data.get('city')
        address = data.get('address')

        if not all([customer_id, full_name, email, phone, city, address]):
            return add_db_mode_header(JsonResponse({'error': 'All fields are required.'}, status=400))

        try:
            customer_id = int(customer_id)
        except ValueError:
            return add_db_mode_header(JsonResponse({'error': 'customer_id must be integer.'}, status=400))

        if customer_id <= 0:
            return add_db_mode_header(JsonResponse({'error': 'customer_id must be positive.'}, status=400))

        if customers_collection.find_one({'customer_id': customer_id}):
            return add_db_mode_header(JsonResponse({'error': f'Customer with ID {customer_id} already exists.'}, status=400))

        new_customer = {
            'customer_id': customer_id,
            'full_name': full_name.strip(),
            'email': email.strip(),
            'phone': phone.strip(),
            'city': city.strip(),
            'address': address.strip()
        }
        res = customers_collection.insert_one(new_customer)
        new_customer['id'] = str(res.inserted_id)
        if '_id' in new_customer:
            del new_customer['_id']
        return add_db_mode_header(JsonResponse(new_customer, status=201))
    except json.JSONDecodeError:
        return add_db_mode_header(JsonResponse({'error': 'Invalid JSON body.'}, status=400))
    except Exception as e:
        return add_db_mode_header(JsonResponse({'error': str(e)}, status=500))

@csrf_exempt
def update_customer(request, customer_id):
    """PUT /customers/update/<customer_id>/ - Update customer"""
    if request.method != 'PUT':
        return add_db_mode_header(JsonResponse({'error': 'Method not allowed. Use PUT.'}, status=405))
    try:
        try:
            customer_id = int(customer_id)
        except ValueError:
            return add_db_mode_header(JsonResponse({'error': 'Invalid customer_id format.'}, status=400))

        existing = customers_collection.find_one({'customer_id': customer_id})
        if not existing:
            return add_db_mode_header(JsonResponse({'error': f'Customer with ID {customer_id} not found.'}, status=404))

        data = json.loads(request.body)
        update_fields = {}
        if 'full_name' in data:
            update_fields['full_name'] = data['full_name'].strip()
        if 'email' in data:
            update_fields['email'] = data['email'].strip()
        if 'phone' in data:
            update_fields['phone'] = data['phone'].strip()
        if 'city' in data:
            update_fields['city'] = data['city'].strip()
        if 'address' in data:
            update_fields['address'] = data['address'].strip()

        if not update_fields:
            return add_db_mode_header(JsonResponse({'error': 'No update fields provided.'}, status=400))

        customers_collection.update_one({'customer_id': customer_id}, {'$set': update_fields})
        updated = customers_collection.find_one({'customer_id': customer_id})
        updated['id'] = str(updated['_id'])
        del updated['_id']
        return add_db_mode_header(JsonResponse(updated))
    except json.JSONDecodeError:
        return add_db_mode_header(JsonResponse({'error': 'Invalid JSON body.'}, status=400))
    except Exception as e:
        return add_db_mode_header(JsonResponse({'error': str(e)}, status=500))

@csrf_exempt
def delete_customer(request, customer_id):
    """DELETE /customers/delete/<customer_id>/ - Delete customer"""
    if request.method != 'DELETE':
        return add_db_mode_header(JsonResponse({'error': 'Method not allowed. Use DELETE.'}, status=405))
    try:
        try:
            customer_id = int(customer_id)
        except ValueError:
            return add_db_mode_header(JsonResponse({'error': 'Invalid customer_id format.'}, status=400))

        existing = customers_collection.find_one({'customer_id': customer_id})
        if not existing:
            return add_db_mode_header(JsonResponse({'error': f'Customer with ID {customer_id} not found.'}, status=404))

        customers_collection.delete_one({'customer_id': customer_id})
        return add_db_mode_header(JsonResponse({'message': f'Customer with ID {customer_id} deleted successfully.'}))
    except Exception as e:
        return add_db_mode_header(JsonResponse({'error': str(e)}, status=500))


# ==========================================
# 4. BOOKING MANAGEMENT APIS
# ==========================================

@csrf_exempt
def get_all_bookings(request):
    """GET /bookings/ - View all bookings"""
    if request.method != 'GET':
        return add_db_mode_header(JsonResponse({'error': 'Method not allowed. Use GET.'}, status=405))
    try:
        bookings = list(bookings_collection.find())
        for b in bookings:
            b['id'] = str(b['_id'])
            del b['_id']
        return add_db_mode_header(JsonResponse(bookings, safe=False))
    except Exception as e:
        return add_db_mode_header(JsonResponse({'error': str(e)}, status=500))

@csrf_exempt
def add_booking(request):
    """POST /bookings/add/ - Add a booking"""
    if request.method != 'POST':
        return add_db_mode_header(JsonResponse({'error': 'Method not allowed. Use POST.'}, status=405))
    try:
        data = json.loads(request.body)
        booking_id = data.get('booking_id')
        customer_name = data.get('customer_name')
        hotel_name = data.get('hotel_name')
        room_number = data.get('room_number')
        check_in = data.get('check_in')
        check_out = data.get('check_out')
        total_amount = data.get('total_amount')
        booking_status = data.get('booking_status', 'Pending')

        if not all([booking_id, customer_name, hotel_name, room_number, check_in, check_out, total_amount is not None]):
            return add_db_mode_header(JsonResponse({'error': 'All fields are required.'}, status=400))

        try:
            booking_id = int(booking_id)
            room_number = int(room_number)
            total_amount = float(total_amount)
        except ValueError:
            return add_db_mode_header(JsonResponse({'error': 'booking_id, room_number must be integer. total_amount must be float.'}, status=400))

        if booking_id <= 0 or room_number <= 0 or total_amount < 0:
            return add_db_mode_header(JsonResponse({'error': 'IDs and amounts must be positive.'}, status=400))
        if booking_status not in ['Confirmed', 'Pending', 'Cancelled']:
            return add_db_mode_header(JsonResponse({'error': 'booking_status must be Confirmed, Pending, or Cancelled.'}, status=400))

        # Check booking_id uniqueness
        if bookings_collection.find_one({'booking_id': booking_id}):
            return add_db_mode_header(JsonResponse({'error': f'Booking with ID {booking_id} already exists.'}, status=400))

        # Find Room to verify status and hotel name match
        room = rooms_collection.find_one({'hotel_name': hotel_name, 'room_number': room_number})
        if not room:
            return add_db_mode_header(JsonResponse({'error': f'Room {room_number} in hotel {hotel_name} does not exist.'}, status=404))

        if booking_status == 'Confirmed':
            if room['status'] == 'Booked':
                return add_db_mode_header(JsonResponse({'error': f'Room {room_number} is already booked.'}, status=400))
            # Mark room as Booked
            rooms_collection.update_one({'room_id': room['room_id']}, {'$set': {'status': 'Booked'}})

        new_booking = {
            'booking_id': booking_id,
            'customer_name': customer_name.strip(),
            'hotel_name': hotel_name.strip(),
            'room_number': room_number,
            'check_in': check_in,
            'check_out': check_out,
            'total_amount': total_amount,
            'booking_status': booking_status
        }
        res = bookings_collection.insert_one(new_booking)
        new_booking['id'] = str(res.inserted_id)
        if '_id' in new_booking:
            del new_booking['_id']
        return add_db_mode_header(JsonResponse(new_booking, status=201))
    except json.JSONDecodeError:
        return add_db_mode_header(JsonResponse({'error': 'Invalid JSON body.'}, status=400))
    except Exception as e:
        return add_db_mode_header(JsonResponse({'error': str(e)}, status=500))

@csrf_exempt
def update_booking(request, booking_id):
    """PUT /bookings/update/<booking_id>/ - Update booking status / details"""
    if request.method != 'PUT':
        return add_db_mode_header(JsonResponse({'error': 'Method not allowed. Use PUT.'}, status=405))
    try:
        try:
            booking_id = int(booking_id)
        except ValueError:
            return add_db_mode_header(JsonResponse({'error': 'Invalid booking_id format.'}, status=400))

        existing = bookings_collection.find_one({'booking_id': booking_id})
        if not existing:
            return add_db_mode_header(JsonResponse({'error': f'Booking with ID {booking_id} not found.'}, status=404))

        data = json.loads(request.body)
        update_fields = {}
        if 'customer_name' in data:
            update_fields['customer_name'] = data['customer_name'].strip()
        if 'hotel_name' in data:
            update_fields['hotel_name'] = data['hotel_name'].strip()
        if 'room_number' in data:
            try:
                update_fields['room_number'] = int(data['room_number'])
            except ValueError:
                return add_db_mode_header(JsonResponse({'error': 'room_number must be integer.'}, status=400))
        if 'check_in' in data:
            update_fields['check_in'] = data['check_in']
        if 'check_out' in data:
            update_fields['check_out'] = data['check_out']
        if 'total_amount' in data:
            try:
                update_fields['total_amount'] = float(data['total_amount'])
            except ValueError:
                return add_db_mode_header(JsonResponse({'error': 'total_amount must be float.'}, status=400))
        if 'booking_status' in data:
            new_status = data['booking_status']
            if new_status not in ['Confirmed', 'Pending', 'Cancelled']:
                return add_db_mode_header(JsonResponse({'error': 'booking_status must be Confirmed, Pending, or Cancelled.'}, status=400))
            update_fields['booking_status'] = new_status

        if not update_fields:
            return add_db_mode_header(JsonResponse({'error': 'No update fields provided.'}, status=400))

        # Check if booking status is updated
        old_status = existing['booking_status']
        new_status = update_fields.get('booking_status', old_status)

        # Room change logic
        current_hotel = update_fields.get('hotel_name', existing['hotel_name'])
        current_room_number = update_fields.get('room_number', existing['room_number'])

        # Find the targeted room
        target_room = rooms_collection.find_one({'hotel_name': current_hotel, 'room_number': current_room_number})
        if not target_room:
            return add_db_mode_header(JsonResponse({'error': f'Target Room {current_room_number} in hotel {current_hotel} does not exist.'}, status=404))

        # If changing status to Confirmed, verify if room is available
        if new_status == 'Confirmed' and (old_status != 'Confirmed' or current_room_number != existing['room_number'] or current_hotel != existing['hotel_name']):
            if target_room['status'] == 'Booked':
                return add_db_mode_header(JsonResponse({'error': f'Target room {current_room_number} is already Booked.'}, status=400))

        # Apply state changes to rooms
        # 1. Release the old room if the room details changed or if status was Confirmed and now is not
        if old_status == 'Confirmed':
            if new_status != 'Confirmed' or current_room_number != existing['room_number'] or current_hotel != existing['hotel_name']:
                old_room = rooms_collection.find_one({'hotel_name': existing['hotel_name'], 'room_number': existing['room_number']})
                if old_room:
                    rooms_collection.update_one({'room_id': old_room['room_id']}, {'$set': {'status': 'Available'}})

        # 2. Lock the new/current room if status is Confirmed
        if new_status == 'Confirmed':
            rooms_collection.update_one({'room_id': target_room['room_id']}, {'$set': {'status': 'Booked'}})

        bookings_collection.update_one({'booking_id': booking_id}, {'$set': update_fields})
        updated = bookings_collection.find_one({'booking_id': booking_id})
        updated['id'] = str(updated['_id'])
        del updated['_id']
        return add_db_mode_header(JsonResponse(updated))
    except json.JSONDecodeError:
        return add_db_mode_header(JsonResponse({'error': 'Invalid JSON body.'}, status=400))
    except Exception as e:
        return add_db_mode_header(JsonResponse({'error': str(e)}, status=500))

@csrf_exempt
def delete_booking(request, booking_id):
    """DELETE /bookings/delete/<booking_id>/ - Delete booking and release room"""
    if request.method != 'DELETE':
        return add_db_mode_header(JsonResponse({'error': 'Method not allowed. Use DELETE.'}, status=405))
    try:
        try:
            booking_id = int(booking_id)
        except ValueError:
            return add_db_mode_header(JsonResponse({'error': 'Invalid booking_id format.'}, status=400))

        existing = bookings_collection.find_one({'booking_id': booking_id})
        if not existing:
            return add_db_mode_header(JsonResponse({'error': f'Booking with ID {booking_id} not found.'}, status=404))

        # Release Room status if booking was Confirmed
        if existing['booking_status'] == 'Confirmed':
            room = rooms_collection.find_one({'hotel_name': existing['hotel_name'], 'room_number': existing['room_number']})
            if room:
                rooms_collection.update_one({'room_id': room['room_id']}, {'$set': {'status': 'Available'}})

        bookings_collection.delete_one({'booking_id': booking_id})
        return add_db_mode_header(JsonResponse({'message': f'Booking with ID {booking_id} deleted successfully.'}))
    except Exception as e:
        return add_db_mode_header(JsonResponse({'error': str(e)}, status=500))


# ==========================================
# 5. PAYMENT MANAGEMENT APIS
# ==========================================

@csrf_exempt
def get_all_payments(request):
    """GET /payments/ - View all payments"""
    if request.method != 'GET':
        return add_db_mode_header(JsonResponse({'error': 'Method not allowed. Use GET.'}, status=405))
    try:
        payments = list(payments_collection.find())
        for p in payments:
            p['id'] = str(p['_id'])
            del p['_id']
        return add_db_mode_header(JsonResponse(payments, safe=False))
    except Exception as e:
        return add_db_mode_header(JsonResponse({'error': str(e)}, status=500))

@csrf_exempt
def add_payment(request):
    """POST /payments/add/ - Process/register a payment"""
    if request.method != 'POST':
        return add_db_mode_header(JsonResponse({'error': 'Method not allowed. Use POST.'}, status=405))
    try:
        data = json.loads(request.body)
        payment_id = data.get('payment_id')
        booking_id = data.get('booking_id')
        customer_name = data.get('customer_name')
        amount = data.get('amount')
        payment_method = data.get('payment_method')
        payment_status = data.get('payment_status', 'Pending')

        if not all([payment_id, booking_id, customer_name, amount is not None, payment_method, payment_status]):
            return add_db_mode_header(JsonResponse({'error': 'All fields are required.'}, status=400))

        try:
            payment_id = int(payment_id)
            booking_id = int(booking_id)
            amount = float(amount)
        except ValueError:
            return add_db_mode_header(JsonResponse({'error': 'payment_id, booking_id must be integer. amount must be float.'}, status=400))

        if payment_id <= 0 or booking_id <= 0 or amount < 0:
            return add_db_mode_header(JsonResponse({'error': 'IDs and amounts must be positive.'}, status=400))
        if payment_method not in ['UPI', 'Credit Card', 'Debit Card', 'Net Banking', 'Cash']:
            return add_db_mode_header(JsonResponse({'error': 'Invalid payment method.'}, status=400))
        if payment_status not in ['Success', 'Pending', 'Failed']:
            return add_db_mode_header(JsonResponse({'error': 'Invalid payment status.'}, status=400))

        # Check payment_id uniqueness
        if payments_collection.find_one({'payment_id': payment_id}):
            return add_db_mode_header(JsonResponse({'error': f'Payment with ID {payment_id} already exists.'}, status=400))

        # Check if booking exists
        booking = bookings_collection.find_one({'booking_id': booking_id})
        if not booking:
            return add_db_mode_header(JsonResponse({'error': f'Booking with ID {booking_id} does not exist.'}, status=404))

        # If payment is Successful, auto-confirm the booking (and mark the room booked!)
        if payment_status == 'Success':
            # Update booking status to Confirmed
            bookings_collection.update_one({'booking_id': booking_id}, {'$set': {'booking_status': 'Confirmed'}})
            # Mark the room as booked
            room = rooms_collection.find_one({'hotel_name': booking['hotel_name'], 'room_number': booking['room_number']})
            if room:
                rooms_collection.update_one({'room_id': room['room_id']}, {'$set': {'status': 'Booked'}})

        new_payment = {
            'payment_id': payment_id,
            'booking_id': booking_id,
            'customer_name': customer_name.strip(),
            'amount': amount,
            'payment_method': payment_method,
            'payment_status': payment_status
        }
        res = payments_collection.insert_one(new_payment)
        new_payment['id'] = str(res.inserted_id)
        if '_id' in new_payment:
            del new_payment['_id']
        return add_db_mode_header(JsonResponse(new_payment, status=201))
    except json.JSONDecodeError:
        return add_db_mode_header(JsonResponse({'error': 'Invalid JSON body.'}, status=400))
    except Exception as e:
        return add_db_mode_header(JsonResponse({'error': str(e)}, status=500))

@csrf_exempt
def update_payment(request, payment_id):
    """PUT /payments/update/<payment_id>/ - Update a payment"""
    if request.method != 'PUT':
        return add_db_mode_header(JsonResponse({'error': 'Method not allowed. Use PUT.'}, status=405))
    try:
        try:
            payment_id = int(payment_id)
        except ValueError:
            return add_db_mode_header(JsonResponse({'error': 'Invalid payment_id format.'}, status=400))

        existing = payments_collection.find_one({'payment_id': payment_id})
        if not existing:
            return add_db_mode_header(JsonResponse({'error': f'Payment with ID {payment_id} not found.'}, status=404))

        data = json.loads(request.body)
        update_fields = {}
        if 'booking_id' in data:
            try:
                update_fields['booking_id'] = int(data['booking_id'])
            except ValueError:
                return add_db_mode_header(JsonResponse({'error': 'booking_id must be integer.'}, status=400))
        if 'customer_name' in data:
            update_fields['customer_name'] = data['customer_name'].strip()
        if 'amount' in data:
            try:
                update_fields['amount'] = float(data['amount'])
            except ValueError:
                return add_db_mode_header(JsonResponse({'error': 'amount must be float.'}, status=400))
        if 'payment_method' in data:
            method = data['payment_method']
            if method not in ['UPI', 'Credit Card', 'Debit Card', 'Net Banking', 'Cash']:
                return add_db_mode_header(JsonResponse({'error': 'Invalid payment method.'}, status=400))
            update_fields['payment_method'] = method
        if 'payment_status' in data:
            status = data['payment_status']
            if status not in ['Success', 'Pending', 'Failed']:
                return add_db_mode_header(JsonResponse({'error': 'Invalid payment status.'}, status=400))
            update_fields['payment_status'] = status

        if not update_fields:
            return add_db_mode_header(JsonResponse({'error': 'No update fields provided.'}, status=400))

        old_status = existing['payment_status']
        new_status = update_fields.get('payment_status', old_status)
        current_booking_id = update_fields.get('booking_id', existing['booking_id'])

        # If payment status is changing to Success
        if new_status == 'Success' and old_status != 'Success':
            booking = bookings_collection.find_one({'booking_id': current_booking_id})
            if booking:
                bookings_collection.update_one({'booking_id': current_booking_id}, {'$set': {'booking_status': 'Confirmed'}})
                room = rooms_collection.find_one({'hotel_name': booking['hotel_name'], 'room_number': booking['room_number']})
                if room:
                    rooms_collection.update_one({'room_id': room['room_id']}, {'$set': {'status': 'Booked'}})

        payments_collection.update_one({'payment_id': payment_id}, {'$set': update_fields})
        updated = payments_collection.find_one({'payment_id': payment_id})
        updated['id'] = str(updated['_id'])
        del updated['_id']
        return add_db_mode_header(JsonResponse(updated))
    except json.JSONDecodeError:
        return add_db_mode_header(JsonResponse({'error': 'Invalid JSON body.'}, status=400))
    except Exception as e:
        return add_db_mode_header(JsonResponse({'error': str(e)}, status=500))

@csrf_exempt
def delete_payment(request, payment_id):
    """DELETE /payments/delete/<payment_id>/ - Delete payment record"""
    if request.method != 'DELETE':
        return add_db_mode_header(JsonResponse({'error': 'Method not allowed. Use DELETE.'}, status=405))
    try:
        try:
            payment_id = int(payment_id)
        except ValueError:
            return add_db_mode_header(JsonResponse({'error': 'Invalid payment_id format.'}, status=400))

        existing = payments_collection.find_one({'payment_id': payment_id})
        if not existing:
            return add_db_mode_header(JsonResponse({'error': f'Payment with ID {payment_id} not found.'}, status=404))

        payments_collection.delete_one({'payment_id': payment_id})
        return add_db_mode_header(JsonResponse({'message': f'Payment with ID {payment_id} deleted successfully.'}))
    except Exception as e:
        return add_db_mode_header(JsonResponse({'error': str(e)}, status=500))

import os
from django.shortcuts import render
from django.http import HttpResponse, Http404
from django.conf import settings

def serve_html(request, filename='index.html'):
    """Serve Frontend HTML pages directly through Django templates"""
    allowed = ['index.html', 'hotels.html', 'rooms.html', 'booking.html', 'payment.html', 'dashboard.html']
    if filename not in allowed:
        if f"{filename}.html" in allowed:
            filename = f"{filename}.html"
        else:
            raise Http404("Page not found")
    return render(request, filename)

def serve_static_root(request, filename):
    """Serve Frontend static files (style.css, script.js) directly from root URL"""
    filepath = os.path.join(settings.BASE_DIR, 'Frontend', filename)
    if not os.path.exists(filepath):
        raise Http404("File not found")
    
    content_type = 'text/plain'
    if filename.endswith('.css'):
        content_type = 'text/css'
    elif filename.endswith('.js'):
        content_type = 'application/javascript'
    elif filename.endswith('.png'):
        content_type = 'image/png'
    elif filename.endswith('.jpg') or filename.endswith('.jpeg'):
        content_type = 'image/jpeg'
    elif filename.endswith('.svg'):
        content_type = 'image/svg+xml'
        
    with open(filepath, 'rb') as f:
        return HttpResponse(f.read(), content_type=content_type)
