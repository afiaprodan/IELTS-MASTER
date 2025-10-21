"use client";
import api from "./api";

export async function startSubscription(currency = "BDT") {
  try {
    const res = await api.post("/subscription/initiate", { currency });
    const url = res.data?.GatewayPageURL;
    if (url) window.location.href = url;
  } catch (e) {
    console.error(e);
  }
}

