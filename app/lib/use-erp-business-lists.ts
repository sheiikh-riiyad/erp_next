"use client";

import { useEffect, useState } from "react";
import { getErpApi, getErrorMessage } from "./erp-api";

type BusinessLists = Awaited<ReturnType<ReturnType<typeof getErpApi>["getBusinessLists"]>>;

export function useErpBusinessLists() {
  const [lists, setLists] = useState<BusinessLists | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getErpApi().getBusinessLists()
      .then((result) => { if (active) setLists(result); })
      .catch((cause: unknown) => { if (active) setError(getErrorMessage(cause)); });
    return () => { active = false; };
  }, []);

  return { lists, error };
}
