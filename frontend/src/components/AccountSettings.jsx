import { useEffect, useRef, useState } from 'react'
import PasswordField from './PasswordField.jsx'
import { changePassword, updateProfile } from '../services/userService.js'

function getErrorMessage(error) {
  return error.response?.data?.message || error.message || 'Please try again.'
}

function AccountSettings({ user, onClose, onProfileUpdated, onPasswordChanged }) {
  const dialogRef = useRef(null)
  const [name, setName] = useState(user.name || '')
  const [profileError, setProfileError] = useState('')
  const [profileSuccess, setProfileSuccess] = useState('')
  const [isSavingProfile, setIsSavingProfile] = useState(false)
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  })
  const [passwordError, setPasswordError] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState('')
  const [isSavingPassword, setIsSavingPassword] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => {
      if (dialog?.open) dialog.close()
    }
  }, [])

  async function handleProfileSubmit(event) {
    event.preventDefault()
    const normalizedName = name.trim()
    if (!normalizedName || normalizedName.length > 100) {
      setProfileError('Name must be between 1 and 100 characters.')
      return
    }
    setIsSavingProfile(true)
    setProfileError('')
    setProfileSuccess('')
    try {
      const updatedUser = await updateProfile(normalizedName)
      onProfileUpdated(updatedUser)
      setName(updatedUser.name)
      setProfileSuccess('Your profile has been updated.')
    } catch (error) {
      setProfileError(getErrorMessage(error))
    } finally {
      setIsSavingProfile(false)
    }
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault()
    setPasswordError('')
    setPasswordSuccess('')
    if (
      !passwords.currentPassword
      || !passwords.newPassword
      || !passwords.confirmNewPassword
    ) {
      setPasswordError('Complete all password fields.')
      return
    }
    if (passwords.newPassword.length < 8) {
      setPasswordError('Use at least 8 characters for your new password.')
      return
    }
    if (passwords.newPassword !== passwords.confirmNewPassword) {
      setPasswordError('New password and confirmation do not match.')
      return
    }

    setIsSavingPassword(true)
    try {
      await changePassword(passwords)
      setPasswordSuccess('Password changed. Sign in again with your new password.')
      onPasswordChanged()
    } catch (error) {
      setPasswordError(getErrorMessage(error))
    } finally {
      setIsSavingPassword(false)
    }
  }

  function changePasswordField(event) {
    const { name, value } = event.target
    setPasswords((current) => ({ ...current, [name]: value }))
    setPasswordError('')
  }

  const isBusy = isSavingProfile || isSavingPassword

  return (
    <dialog
      aria-labelledby="account-settings-title"
      className="app-dialog feature-dialog"
      onCancel={(event) => {
        event.preventDefault()
        if (!isBusy) onClose()
      }}
      ref={dialogRef}
    >
      <div className="dialog-heading">
        <div>
          <p className="eyebrow">YOUR ACCOUNT</p>
          <h2 id="account-settings-title">Profile & security</h2>
        </div>
        <button
          aria-label="Close account settings"
          className="dialog-close"
          disabled={isBusy}
          onClick={onClose}
          type="button"
        >
          ×
        </button>
      </div>
      <div className="feature-dialog-content account-settings-content">
        <form onSubmit={handleProfileSubmit}>
          <h3>Profile</h3>
          <p className="settings-email">{user.email}</p>
          <div className="field">
            <label htmlFor="profile-name">Name</label>
            <input
              autoComplete="name"
              id="profile-name"
              maxLength={100}
              onChange={(event) => {
                setName(event.target.value)
                setProfileError('')
                setProfileSuccess('')
              }}
              value={name}
            />
          </div>
          {profileError && <div className="api-error" role="alert">{profileError}</div>}
          {profileSuccess && <p className="success-message" role="status">{profileSuccess}</p>}
          <button className="button-primary" disabled={isBusy} type="submit">
            {isSavingProfile ? 'Saving…' : 'Save profile'}
          </button>
        </form>

        <form className="password-change-form" onSubmit={handlePasswordSubmit}>
          <h3>Change password</h3>
          <PasswordField
            autoComplete="current-password"
            id="current-password"
            label="Current password"
            name="currentPassword"
            onChange={changePasswordField}
            value={passwords.currentPassword}
          />
          <PasswordField
            autoComplete="new-password"
            id="new-password"
            label="New password"
            name="newPassword"
            onChange={changePasswordField}
            value={passwords.newPassword}
          />
          <PasswordField
            autoComplete="new-password"
            id="confirm-new-password"
            label="Confirm new password"
            name="confirmNewPassword"
            onChange={changePasswordField}
            value={passwords.confirmNewPassword}
          />
          <p className="password-hint">Use at least 8 characters.</p>
          {passwordError && <div className="api-error" role="alert">{passwordError}</div>}
          {passwordSuccess && <p className="success-message" role="status">{passwordSuccess}</p>}
          <button className="button-primary" disabled={isBusy} type="submit">
            {isSavingPassword ? 'Updating…' : 'Update password'}
          </button>
        </form>
      </div>
    </dialog>
  )
}

export default AccountSettings
