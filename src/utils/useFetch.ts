import { useEffect, useState } from "react";


export function useFetch<T>(url: string) {
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);


    useEffect(() => {
        let mounted = true;
        setLoading(true);
        setError(null);
        fetch(url)
            .then(async (res) => {
                if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
                return res.json();
            })
            .then((json) => {
                if (!mounted) return;
                setData(json as T);
            })
            .catch((err: any) => {
                if (!mounted) return;
                setError(err.message || "Failed to fetch");
            })
            .finally(() => {
                if (!mounted) return;
                setLoading(false);
            });
        return () => {
            mounted = false;
        };
    }, [url]);


    return { data, loading, error } as const;
}