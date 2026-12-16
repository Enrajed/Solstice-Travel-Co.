from django.db import models
class contact(models.Model):
    name = models.CharField(max_length=100)
    email = models.EmailField()
    phone = models.CharField(max_length=10,)
    def __str__(self):
        return self.name

class address(models.Model):
    street = models.CharField(max_length=100)
    city = models.CharField(max_length=50)
    state = models.CharField(max_length=50)
    def __str__(self):
        return f"{self.street}, {self.city}, {self.state}"

class destinations(models.Model):
    name = models.CharField(max_length=100)
    address = models.ForeignKey(address, on_delete=models.CASCADE)
    def __str__(self):
        return self.name

class accomodations(models.Model):
    name = models.CharField(max_length=100)
    stay_duration = models.CharField(max_length=3)
    address = models.ForeignKey(address, on_delete=models.CASCADE)
    def __str__(self):
        return self.name

class commuting(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField()
    address = models.ForeignKey(address, on_delete=models.CASCADE)
    def __str__(self):
        return self.name

class duration(models.Model):
    duration = models.CharField(max_length=2)
    def __str__(self):
        return self.duration