from django.db import models

# Create your models here.

class Patient(models.Model):
    patient_name = models.CharField(max_length=100)
    age = models.IntegerField()
    gender = models.CharField(max_length=10)
    phone = models.CharField(max_length=15)
    disease = models.CharField(max_length=100)
    address = models.CharField(max_length=200)

    def __str__(self):
        return self.patient_name
