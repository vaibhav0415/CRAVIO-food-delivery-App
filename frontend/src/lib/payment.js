import axios from 'axios';

const loadRazorpay = () => new Promise((resolve,reject)=>{
    if (window.Razorpay) return resolve();
    const script=document.createElement("script");
    script.src="https://checkout.razorpay.com/v1/checkout.js";
    script.onload=resolve;
    script.onerror=()=>{ script.remove(); reject(new Error("Could not load Razorpay")); };
    document.body.appendChild(script);
});

/** Opens the Razorpay payment window. The server checks the result. */
export async function payOnline({checkout,orderId,url,token,prefill}) {
    await loadRazorpay();
    new window.Razorpay({
        ...checkout,
        name:"Cravio",
        prefill,
        handler: async (payment) => {
            try {
                const response=await axios.post(url+"/api/order/verify",{orderId,...payment},{headers:{token}});
                if (!response.data.success) alert(response.data.message);
            } catch {
                alert("Payment made, but it could not be confirmed. Please check My Orders.");
            }
            window.location.replace("/myorders");
        }
    }).open();
}
