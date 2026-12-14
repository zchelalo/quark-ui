import { type FormEvent, useState } from 'react'
import styles from '@/catalog/catalog.module.css'
import { ExampleCardHeader } from '@/catalog/examples/example-card-header'
import { Button } from '@/components/atoms/button'
import { Checkbox } from '@/components/atoms/checkbox'
import { FlexBox } from '@/components/atoms/flex-box'
import { InputPassword } from '@/components/atoms/input-password'
import { InputText } from '@/components/atoms/input-text'
import { Text } from '@/components/atoms/text'
import { TextArea } from '@/components/atoms/text-area'
import { Badge } from '@/components/molecules/badge'
import { Card } from '@/components/molecules/card'
import { Field } from '@/components/molecules/field'

interface ProfileValues {
  name: string
  password: string
  bio: string
  consent: boolean
}

type ProfileErrors = Partial<Record<'name' | 'password' | 'consent', string>>

function UserIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>
  )
}

export function ProfileFormCard() {
  const [profile, setProfile] = useState<ProfileValues>({
    name: '',
    password: '',
    bio: '',
    consent: false,
  })
  const [profileErrors, setProfileErrors] = useState<ProfileErrors>({})
  const [profileSaved, setProfileSaved] = useState<string | null>(null)

  function updateProfile<Key extends keyof ProfileValues>(
    key: Key,
    value: ProfileValues[Key],
  ) {
    setProfile((current) => ({ ...current, [key]: value }))
  }

  function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors: ProfileErrors = {}
    if (profile.name.trim().length === 0) {
      errors.name = 'Escribe tu nombre.'
    }
    if (profile.password.length < 8) {
      errors.password = 'Usa al menos 8 caracteres.'
    }
    if (!profile.consent) {
      errors.consent = 'Acepta los términos para continuar.'
    }
    setProfileErrors(errors)
    if (Object.keys(errors).length > 0) {
      setProfileSaved(null)
      return
    }
    setProfileSaved(`Perfil guardado para ${profile.name.trim()}.`)
  }

  function resetProfile() {
    setProfile({ name: '', password: '', bio: '', consent: false })
    setProfileErrors({})
    setProfileSaved(null)
  }

  return (
    <Card
      header={
        <ExampleCardHeader
          hint="Formulario nativo"
          meta={<Badge variant="success">Activo</Badge>}
          title="Perfil completo"
        />
      }
      footer={
        <FlexBox
          alignItems="center"
          className={styles.fill}
          gap={3}
          justifyContent="spaceBetween"
          wrap="wrap"
        >
          <p className={styles.footerHint}>
            Los valores se envían con el formulario.
          </p>
          <FlexBox gap={2}>
            <Button
              appearance="outlined"
              onClick={resetProfile}
              variant="default"
            >
              Cancelar
            </Button>
            <Button form="profile-form" type="submit">
              Guardar cambios
            </Button>
          </FlexBox>
        </FlexBox>
      }
    >
      <form
        className={styles.fill}
        id="profile-form"
        noValidate
        onSubmit={handleProfileSubmit}
      >
        <FlexBox direction="column" alignItems="stretch" gap={4}>
          <Field
            description="Se guarda solo en esta demo."
            error={profileErrors.name}
            id="display-name"
            label="Nombre"
            required
          >
            <InputText
              autoComplete="name"
              error={Boolean(profileErrors.name)}
              iconStart={<UserIcon />}
              name="displayName"
              onChange={(event) => updateProfile('name', event.target.value)}
              placeholder="Ada Lovelace"
              required
              value={profile.name}
            />
          </Field>

          <Field
            description="Mínimo 8 caracteres."
            error={profileErrors.password}
            id="account-password"
            label="Contraseña"
            required
          >
            <InputPassword
              autoComplete="new-password"
              error={Boolean(profileErrors.password)}
              name="password"
              onChange={(event) =>
                updateProfile('password', event.target.value)
              }
              required
              value={profile.password}
            />
          </Field>

          <Field
            description="Cuéntanos qué construyes."
            id="bio"
            label="Descripción"
          >
            <TextArea
              name="bio"
              onChange={(event) => updateProfile('bio', event.target.value)}
              placeholder="Una descripción breve…"
              rows={3}
              value={profile.bio}
            />
          </Field>

          <div className={styles.checkboxField}>
            <label className={styles.checkboxRow} htmlFor="consent">
              <Checkbox
                id="consent"
                aria-describedby={
                  profileErrors.consent ? 'consent-error' : undefined
                }
                aria-invalid={Boolean(profileErrors.consent)}
                checked={profile.consent}
                error={Boolean(profileErrors.consent)}
                name="consent"
                onChange={(event) =>
                  updateProfile('consent', event.target.checked)
                }
                required
              />
              <Text variant="span" typographySize="small">
                Acepto los términos de esta demo.
              </Text>
            </label>
            {profileErrors.consent ? (
              <Text
                className={styles.fieldError}
                id="consent-error"
                typographySize="small"
              >
                {profileErrors.consent}
              </Text>
            ) : null}
          </div>

          <Text
            aria-live="polite"
            className={styles.status}
            role="status"
            typographySize="small"
          >
            {profileSaved ?? 'Todavía no hay cambios guardados.'}
          </Text>
        </FlexBox>
      </form>
    </Card>
  )
}
