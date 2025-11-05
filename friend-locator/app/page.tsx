"use client"

import { useState, useEffect, Suspense } from 'react'
import dynamic from 'next/dynamic'

const LocationMap = dynamic(() => import('./components/LocationMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-96 bg-gray-100 rounded-lg flex items-center justify-center">
      <p className="text-gray-500">Loading map...</p>
    </div>
  )
})

interface Friend {
  id: string
  name: string
  phone: string
  latitude: number
  longitude: number
  distance?: number
  isNearby?: boolean
}

export default function Home() {
  const [myLocation, setMyLocation] = useState<{ latitude: number; longitude: number } | null>(null)
  const [friends, setFriends] = useState<Friend[]>([])
  const [newFriend, setNewFriend] = useState({ name: '', phone: '' })
  const [locationError, setLocationError] = useState<string>('')
  const [isLoadingLocation, setIsLoadingLocation] = useState(false)

  useEffect(() => {
    getMyLocation()
    loadFriendsFromStorage()
  }, [])

  useEffect(() => {
    if (myLocation && friends.length > 0) {
      updateFriendsDistances()
    }
  }, [myLocation, friends.length])

  const getMyLocation = () => {
    setIsLoadingLocation(true)
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setMyLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          })
          setLocationError('')
          setIsLoadingLocation(false)
        },
        (error) => {
          setLocationError('Unable to get your location. Please enable location services.')
          setIsLoadingLocation(false)
          console.error('Error getting location:', error)
        }
      )
    } else {
      setLocationError('Geolocation is not supported by your browser.')
      setIsLoadingLocation(false)
    }
  }

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371
    const dLat = (lat2 - lat1) * (Math.PI / 180)
    const dLon = (lon2 - lon1) * (Math.PI / 180)
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) *
        Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  const updateFriendsDistances = () => {
    if (!myLocation) return

    const updatedFriends = friends.map((friend) => {
      const distance = calculateDistance(
        myLocation.latitude,
        myLocation.longitude,
        friend.latitude,
        friend.longitude
      )
      return {
        ...friend,
        distance,
        isNearby: distance < 5,
      }
    })

    setFriends(updatedFriends)
  }

  const loadFriendsFromStorage = () => {
    const stored = localStorage.getItem('friends')
    if (stored) {
      setFriends(JSON.parse(stored))
    }
  }

  const saveFriendsToStorage = (friendsList: Friend[]) => {
    localStorage.setItem('friends', JSON.stringify(friendsList))
  }

  const addFriend = () => {
    if (!newFriend.name || !newFriend.phone) {
      alert('Please enter both name and phone number')
      return
    }

    const randomLat = myLocation ? myLocation.latitude + (Math.random() - 0.5) * 0.1 : 33.5731 + (Math.random() - 0.5) * 0.1
    const randomLon = myLocation ? myLocation.longitude + (Math.random() - 0.5) * 0.1 : -7.5898 + (Math.random() - 0.5) * 0.1

    const friend: Friend = {
      id: Date.now().toString(),
      name: newFriend.name,
      phone: newFriend.phone,
      latitude: randomLat,
      longitude: randomLon,
    }

    const updatedFriends = [...friends, friend]
    setFriends(updatedFriends)
    saveFriendsToStorage(updatedFriends)
    setNewFriend({ name: '', phone: '' })
  }

  const removeFriend = (id: string) => {
    const updatedFriends = friends.filter((f) => f.id !== id)
    setFriends(updatedFriends)
    saveFriendsToStorage(updatedFriends)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Friend Locator</h1>
          <p className="text-gray-600">Track your friends and see who's nearby</p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-800">Your Location</h2>
            <button
              onClick={getMyLocation}
              disabled={isLoadingLocation}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:bg-gray-400"
            >
              {isLoadingLocation ? 'Loading...' : 'Refresh'}
            </button>
          </div>

          {locationError ? (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
              {locationError}
            </div>
          ) : myLocation ? (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-green-800 font-medium">Location detected!</p>
              <p className="text-green-600 text-sm mt-1">
                Lat: {myLocation.latitude.toFixed(4)}, Lon: {myLocation.longitude.toFixed(4)}
              </p>
            </div>
          ) : (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-gray-600">
              Waiting for location...
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Add Friend</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Name</label>
              <input
                type="text"
                value={newFriend.name}
                onChange={(e) => setNewFriend({ ...newFriend, name: e.target.value })}
                placeholder="Enter friend's name"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
              <input
                type="tel"
                value={newFriend.phone}
                onChange={(e) => setNewFriend({ ...newFriend, phone: e.target.value })}
                placeholder="+212 6XX XXX XXX"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
              />
            </div>
            <button
              onClick={addFriend}
              className="w-full px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white font-medium rounded-lg hover:from-blue-600 hover:to-purple-600 transition-all shadow-md hover:shadow-lg"
            >
              Add Friend
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Location Map</h2>
          <LocationMap myLocation={myLocation} friends={friends} />
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">
            Friends List ({friends.length})
          </h2>

          {friends.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>No friends added yet. Add your first friend above!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {friends
                .sort((a, b) => (a.distance || 0) - (b.distance || 0))
                .map((friend) => (
                  <div
                    key={friend.id}
                    className={`p-4 rounded-lg border-2 transition-all ${
                      friend.isNearby
                        ? 'bg-green-50 border-green-300'
                        : 'bg-gray-50 border-gray-200'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-gray-800">{friend.name}</h3>
                          {friend.isNearby && (
                            <span className="px-2 py-1 bg-green-500 text-white text-xs font-medium rounded-full">
                              Nearby
                            </span>
                          )}
                        </div>
                        <p className="text-gray-600 text-sm mb-2">{friend.phone}</p>
                        {friend.distance !== undefined && (
                          <p className="text-sm font-medium text-gray-700">
                            Distance: {friend.distance.toFixed(2)} km
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => removeFriend(friend.id)}
                        className="px-3 py-1 bg-red-500 text-white text-sm rounded-lg hover:bg-red-600 transition-colors"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>

        <div className="mt-6 text-center text-sm text-gray-500">
          <p>Friends within 5km are marked as "Nearby"</p>
        </div>
      </div>
    </div>
  )
}
