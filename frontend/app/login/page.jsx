import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import React from 'react'
import LoginPage from './LoginPage'
import { getCookie } from 'cookies-next'

async function Page() {
  const userAuth = await getCookie('auth', { cookies })

  if (userAuth) return redirect('/dashboard')

  return <LoginPage />

}

export default Page