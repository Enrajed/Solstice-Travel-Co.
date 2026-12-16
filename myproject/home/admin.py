from django.contrib import admin
from .models import contact, address, destinations, accomodations, commuting, duration
admin.site.register(contact)
admin.site.register(address)
admin.site.register(destinations)
admin.site.register(accomodations)
admin.site.register(commuting)
admin.site.register(duration)
# Register your models here.
