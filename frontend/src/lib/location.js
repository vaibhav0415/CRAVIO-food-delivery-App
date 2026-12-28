const currentPosition = () => new Promise((resolve,reject)=>{
    if (!navigator.geolocation) return reject(new Error("Location is not supported"));
    navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:true,timeout:15000});
});

/** Turns the device location into address fields, using OpenStreetMap. */
export async function findAddress() {
    const {coords}=await currentPosition();
    const query=new URLSearchParams({format:"jsonv2",lat:coords.latitude,lon:coords.longitude,"accept-language":"en"});
    const response=await fetch(`https://nominatim.openstreetmap.org/reverse?${query}`);
    if (!response.ok) throw new Error("Address lookup failed");

    const {address={}}=await response.json();
    return {
        street:[address.house_number,address.road,address.neighbourhood || address.suburb].filter(Boolean).join(", "),
        city:address.city || address.town || address.village || address.county || "",
        state:address.state || "",
        zipcode:address.postcode || "",
        country:address.country || "",
    };
}
