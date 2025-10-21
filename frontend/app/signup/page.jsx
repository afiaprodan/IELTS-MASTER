import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import React from 'react'
import SignupPage from './SignupPage'
import { getCookie } from 'cookies-next'

async function Page() {
  const userAuth = await getCookie('auth', { cookies })
  if (userAuth) return redirect('/dashboard')

  return <SignupPage />

}

export default Page