import React, { useContext, useEffect, useState } from 'react'
import './PlaceOrder.css';
import { StoreContext } from '../../context/StoreContext';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const loadRazorpay = () => new Promise((resolve,reject)=>{
  if (window.Razorpay) return resolve();
  const script=document.createElement("script");
  script.src="https://checkout.razorpay.com/v1/checkout.js";
  script.onload=resolve;
  script.onerror=()=>{ script.remove(); reject(new Error("Could not load Razorpay")); };
  document.body.appendChild(script);
});

const PlaceOrder = () => {
  const {getTotalCartAmount,token,food_list,cartItems,url}=useContext(StoreContext);
  const [data,setData]=useState({
    firstName:"",
    lastName:"",
    email:"",
    street:"",
    city:"",
    state:"",
    zipcode:"",
    country:"",
    phone:""
  }) 

  const [paymentMethod,setPaymentMethod]=useState("cod");
  const [placing,setPlacing]=useState(false);

  const onChangeHandler =(event)=>{
    const name = event.target.name;
    const value=event.target.value;
    setData(data=>({...data,[name]:value}))
  }

  // Opens the Razorpay payment window; the server checks the result.
  const payOnline = async ({checkout,orderId}) => {
    await loadRazorpay();
    new window.Razorpay({
      ...checkout,
      name:"Cravio",
      prefill:{name:`${data.firstName} ${data.lastName}`,email:data.email,contact:data.phone},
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

  const placeOrder =async(event)=>{
    event.preventDefault();
    // Only ids and quantities are sent; the server works out the prices.
    const items = food_list
      .filter((item)=>cartItems[item._id]>0)
      .map((item)=>({_id:item._id, quantity:cartItems[item._id]}));
    setPlacing(true);
    try {
      const {data:result}=await axios.post(url+"/api/order/place",{address:data,items,paymentMethod},{headers:{token}});
      if (!result.success) alert(result.message);
      else if (paymentMethod==="cod") window.location.replace("/myorders");
      else await payOnline(result);
    } catch {
      alert("Could not reach the server. Please try again.");
    }
    setPlacing(false);
  }

  const navigate = useNavigate();

  
  useEffect(()=>{
    if (!token) {
      navigate('/cart')
    }else if(getTotalCartAmount()===0){
      navigate('/cart')
    }
  },[token])

  return (
    <form onSubmit={placeOrder} className='place-order'> 
        <div className="place-order-left">
          <p className="title">Delivery Information</p>
          <div className="multi-feilds">
            <input required name='firstName' onChange={onChangeHandler} value={data.firstName} type="text" placeholder='First Name' />
            <input required name='lastName' onChange={onChangeHandler} value={data.lastName} type="text" placeholder='Last Name' />
          </div>
          <input required name='email' onChange={onChangeHandler} value={data.email} type="email" placeholder='Email address' />
          <input required name='street' onChange={onChangeHandler} value={data.street} type="text" placeholder='Street' />
          <div className="multi-feilds">
            <input required name='city' onChange={onChangeHandler} value={data.city} type="text" placeholder='City' />
            <input required name='state' onChange={onChangeHandler} value={data.state} type="text" placeholder='State' />
          </div>
          <div className="multi-feilds">
            <input required name='zipcode' onChange={onChangeHandler} value={data.zipcode} type="text" placeholder='Zip Code' />
            <input required name='country' onChange={onChangeHandler} value={data.country} type="text" placeholder='Country' />
          </div>
          <input required name='phone' onChange={onChangeHandler} value={data.phone} type="text" placeholder='Phone' />
        </div>
        <div className="place-order-right">
        <div className="cart-total">
            <h2>Cart Totals</h2>
            <div>
            <div className="cart-total-details">
                <p>Subtotal</p>
                <p>₹{getTotalCartAmount()}</p>
              </div>
              <hr />
              <div className="cart-total-details">
                <p>Delivery Fee</p>
                <p>₹{getTotalCartAmount()===0 ? 0 :2}</p>
              </div>
              <hr />
              <div className="cart-total-details">
                <b>Total</b>
                <b>₹{getTotalCartAmount()===0 ? 0 : getTotalCartAmount()+2}</b>
              </div>
            </div>
              <fieldset className='payment-method'>
                <legend>Payment method</legend>
                <label><input type='radio' name='payment' checked={paymentMethod==="cod"} onChange={()=>setPaymentMethod("cod")} /> Cash on Delivery</label>
                <label><input type='radio' name='payment' checked={paymentMethod==="razorpay"} onChange={()=>setPaymentMethod("razorpay")} /> Pay online (UPI / card)</label>
              </fieldset>
              <button type='submit' disabled={placing}>{placing ? "PLEASE WAIT..." : paymentMethod==="cod" ? "PLACE ORDER" : "PROCEED TO PAYMENT"}</button>
          </div>
        </div>
    </form>
  )
}

export default PlaceOrder
