import { useState, useEffect, useCallback } from 'react'
import { socketClientService } from '../services/socketClient'
import type { RoomSnapshot, RaceSettings, VehicleAvatarId } from '../types/room.types'

export function useMultiplayerRoom() {
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(() => socketClientService.getRoomSnapshot())
  const [roomError, setRoomError] = useState<string | null>(null)
  const [isOperating, setIsOperating] = useState(false)

  useEffect(() => {
    const unsubSnapshot = socketClientService.subscribeRoomSnapshot((newSnapshot) => {
      setSnapshot(newSnapshot ? { ...newSnapshot } : null)
      if (newSnapshot) {
        setRoomError(null)
      }
    })

    const unsubClosed = socketClientService.subscribeRoomClosed((reason, message) => {
      setSnapshot(null)
      if (message) {
        setRoomError(message)
      } else if (reason === 'HOST_CLOSED') {
        setRoomError('The host has closed the room. You have been returned to the multiplayer lobby.')
      } else {
        setRoomError(`Room closed: ${reason}`)
      }
    })

    const unsubRemoved = socketClientService.subscribeRoomRemoved((reason) => {
      setSnapshot(null)
      setRoomError(`Removed from room: ${reason}`)
    })

    // Listen to matchmaking:matched to transition into matchmade room
    const rawSocket = socketClientService.getRawSocket()
    const onMatchmade = (data: { room: RoomSnapshot }) => {
      if (data && data.room) {
        setSnapshot({ ...data.room })
        setRoomError(null)
      }
    }
    if (rawSocket) {
      rawSocket.on('matchmaking:matched', onMatchmade)
    }

    return () => {
      unsubSnapshot()
      unsubClosed()
      unsubRemoved()
      if (rawSocket) {
        rawSocket.off('matchmaking:matched', onMatchmade)
      }
    }
  }, [])

  const createRoom = useCallback(async (params: { name: string; settings?: Partial<RaceSettings>; vehicleId?: VehicleAvatarId }) => {
    setIsOperating(true)
    setRoomError(null)
    try {
      const room = await socketClientService.createRoom(params)
      setSnapshot(room)
      return room
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create room'
      setRoomError(msg)
      throw err
    } finally {
      setIsOperating(false)
    }
  }, [])

  const joinRoom = useCallback(async (code: string, vehicleId?: VehicleAvatarId) => {
    setIsOperating(true)
    setRoomError(null)
    try {
      const room = await socketClientService.joinRoom(code, vehicleId)
      setSnapshot(room)
      return room
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to join room'
      setRoomError(msg)
      throw err
    } finally {
      setIsOperating(false)
    }
  }, [])

  const setReady = useCallback(async (isReady: boolean) => {
    setIsOperating(true)
    setRoomError(null)
    try {
      const room = await socketClientService.setReady(isReady)
      setSnapshot(room)
      return room
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update ready state'
      setRoomError(msg)
      throw err
    } finally {
      setIsOperating(false)
    }
  }, [])

  const selectVehicle = useCallback(async (vehicleId: VehicleAvatarId) => {
    setIsOperating(true)
    setRoomError(null)
    try {
      const room = await socketClientService.selectVehicle(vehicleId)
      setSnapshot(room)
      return room
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to select vehicle'
      setRoomError(msg)
      throw err
    } finally {
      setIsOperating(false)
    }
  }, [])

  const updateSettings = useCallback(async (settings: Partial<RaceSettings>) => {
    setIsOperating(true)
    setRoomError(null)
    try {
      const room = await socketClientService.updateSettings(settings)
      setSnapshot(room)
      return room
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update race settings'
      setRoomError(msg)
      throw err
    } finally {
      setIsOperating(false)
    }
  }, [])

  const kickMember = useCallback(async (targetUserId: string) => {
    setIsOperating(true)
    setRoomError(null)
    try {
      const room = await socketClientService.kickMember(targetUserId)
      setSnapshot(room)
      return room
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to kick player'
      setRoomError(msg)
      throw err
    } finally {
      setIsOperating(false)
    }
  }, [])

  const leaveRoom = useCallback(async () => {
    setIsOperating(true)
    try {
      await socketClientService.leaveRoom()
      setSnapshot(null)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to leave room'
      setRoomError(msg)
      throw err
    } finally {
      setIsOperating(false)
    }
  }, [])

  return {
    snapshot,
    roomError,
    isOperating,
    clearError: () => setRoomError(null),
    createRoom,
    joinRoom,
    setReady,
    selectVehicle,
    updateSettings,
    kickMember,
    leaveRoom,
  }
}
