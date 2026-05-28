const WISHLIST_KEY = 'hms_saved_rooms'

const hotelPhotos = [
  'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1616046229478-9901c5536a45?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1618220179428-22790b461013?auto=format&fit=crop&w=1200&q=80',
]

const localityNames = [
  'Civil Lines',
  'City Centre',
  'Railway Station Road',
  'Business District',
  'Lake View',
  'Old Town',
]

const amenityPool = [
  'AC',
  'Wi-Fi',
  'TV',
  'Power backup',
  'Parking',
  'Elevator',
  'In-house restaurant',
  'CCTV',
  'Card payment',
  'Couple friendly',
]

export const offerCodes = [
  {
    code: 'STAYCURATED',
    title: 'Curated stay benefit',
    description: '15% off on first confirmed stay',
  },
  {
    code: 'CALM500',
    title: 'Rs 500 comfort credit',
    description: 'Valid above Rs 2,500',
  },
  {
    code: 'WEEKENDCALM',
    title: 'Weekend calm',
    description: '10% off for short escapes',
  },
]

export const paymentModes = [
  {
    value: 'pay_at_hotel',
    label: 'Pay at reception',
    helper: 'Settle during arrival',
  },
  {
    value: 'upi',
    label: 'UPI',
    helper: 'Fast digital confirmation',
  },
  {
    value: 'card',
    label: 'Card',
    helper: 'Credit or debit card',
  },
  {
    value: 'net_banking',
    label: 'Net banking',
    helper: 'Bank transfer preference',
  },
]

export function getSavedRoomIds() {
  try {
    const parsed = JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]')
    return Array.isArray(parsed) ? parsed.map(String) : []
  } catch {
    return []
  }
}

export function toggleSavedRoom(roomId) {
  const savedIds = new Set(getSavedRoomIds())
  const normalizedRoomId = String(roomId)

  if (savedIds.has(normalizedRoomId)) {
    savedIds.delete(normalizedRoomId)
  } else {
    savedIds.add(normalizedRoomId)
  }

  const nextValue = [...savedIds]
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(nextValue))
  return nextValue
}

export function getNights(checkInDate, checkOutDate) {
  const checkIn = new Date(checkInDate)
  const checkOut = new Date(checkOutDate)

  if (Number.isNaN(checkIn.getTime()) || Number.isNaN(checkOut.getTime()) || checkOut <= checkIn) {
    return 1
  }

  return Math.max(1, Math.ceil((checkOut.getTime() - checkIn.getTime()) / (24 * 60 * 60 * 1000)))
}

export function getDiscountForCoupon(subtotal, couponCode) {
  const normalizedCouponCode = String(couponCode || '').trim().toUpperCase()

  if (normalizedCouponCode === 'STAYCURATED' || normalizedCouponCode === 'HMSWELCOME') {
    return Math.round(subtotal * 0.15)
  }

  if ((normalizedCouponCode === 'CALM500' || normalizedCouponCode === 'STAYSMART') && subtotal >= 2500) {
    return Math.min(500, subtotal)
  }

  if (normalizedCouponCode === 'WEEKENDCALM' || normalizedCouponCode === 'WEEKEND10') {
    return Math.round(subtotal * 0.1)
  }

  return 0
}

export function calculateStayQuote({ nightlyRate, checkInDate, checkOutDate, couponCode }) {
  const nights = getNights(checkInDate, checkOutDate)
  const subtotal = Math.max(0, Number(nightlyRate || 0) * nights)
  const discount = getDiscountForCoupon(subtotal, couponCode)
  const taxableAmount = Math.max(0, subtotal - discount)
  const taxes = Math.round(taxableAmount * 0.12)

  return {
    nights,
    subtotal,
    discount,
    taxes,
    total: taxableAmount + taxes,
  }
}

export function getRoomProfile(room) {
  const id = Number(room?.id || 1)
  const rating = (4 + ((id * 7) % 9) / 10).toFixed(1)
  const reviewCount = 82 + ((id * 31) % 420)
  const basePrice = Number(room?.roomType?.basePrice || 0)
  const strikePrice = Math.round(basePrice * 1.38)
  const amenities = amenityPool.filter((_, index) => (index + id) % 3 !== 0).slice(0, 7)
  const primaryPhoto = room?.imageUrl || hotelPhotos[id % hotelPhotos.length]

  return {
    title: `${room?.roomType?.name || 'Signature'} Stay ${room?.roomNumber || ''}`.trim(),
    locality: localityNames[id % localityNames.length],
    city: 'Your City',
    distance: `${(0.8 + (id % 6) * 0.7).toFixed(1)} km from city centre`,
    rating,
    reviewCount,
    photo: primaryPhoto,
    gallery: [
      primaryPhoto,
      ...[1, 2].map((offset) => hotelPhotos[(id + offset) % hotelPhotos.length]),
    ],
    amenities,
    strikePrice,
    urgency: id % 2 === 0 ? 'Quiet wing requested often' : 'Flexible cancellation before check-in',
    badge: id % 3 === 0 ? 'Quiet Collection' : id % 3 === 1 ? 'Work Ready' : 'Family Comfort',
  }
}

export function filterAndSortRooms(rooms, filters) {
  const selectedAmenities = filters.amenities || []
  const maxPrice = Number(filters.maxPrice || 0)
  const minRating = Number(filters.minRating || 0)

  const filteredRooms = rooms.filter((room) => {
    const profile = getRoomProfile(room)
    const price = Number(room.roomType?.basePrice || 0)
    const priceMatches = !maxPrice || price <= maxPrice
    const ratingMatches = !minRating || Number(profile.rating) >= minRating
    const amenityMatches = selectedAmenities.every((amenity) => profile.amenities.includes(amenity))

    return priceMatches && ratingMatches && amenityMatches
  })

  return filteredRooms.sort((leftRoom, rightRoom) => {
    const leftProfile = getRoomProfile(leftRoom)
    const rightProfile = getRoomProfile(rightRoom)

    if (filters.sortBy === 'price_low') {
      return Number(leftRoom.roomType?.basePrice || 0) - Number(rightRoom.roomType?.basePrice || 0)
    }

    if (filters.sortBy === 'price_high') {
      return Number(rightRoom.roomType?.basePrice || 0) - Number(leftRoom.roomType?.basePrice || 0)
    }

    if (filters.sortBy === 'rating') {
      return Number(rightProfile.rating) - Number(leftProfile.rating)
    }

    return Number(rightProfile.rating) * 100 - Number(leftProfile.rating) * 100
  })
}

export function getAmenityOptions() {
  return amenityPool.slice(0, 8)
}
