import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import React from 'react'
import { getCookie } from 'cookies-next'
import AdminLoginPage from './AdminLoginPage'

async function Page() {
  const adminAuth = await getCookie('admin_auth', { cookies })

  if (adminAuth) return redirect('/admin/dashboard')

  return <AdminLoginPage />

}

export default Page