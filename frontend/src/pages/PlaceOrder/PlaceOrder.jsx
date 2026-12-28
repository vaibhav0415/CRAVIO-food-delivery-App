import React, { useContext, useEffect, useState } from 'react'
import './PlaceOrder.css';
import { StoreContext } from '../../context/StoreContext';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { payOnline } from '../../lib/payment';
import { findAddress } from '../../lib/location';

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

  const [locating,setLocating]=useState(false);
  const [locationNote,setLocationNote]=useState("");

  // overwrite=true replaces the whole address, so two places are never mixed.
  // overwrite=false fills only the boxes the customer has not typed in yet.
  const useMyLocation = async (overwrite) => {
    setLocating(true);
    setLocationNote("");
    try {
      const address=await findAddress();
      setData((current)=>{
        const next={...current};
        for (const [key,value] of Object.entries(address)) {
          if (overwrite || !current[key]) next[key]=value;
        }
        return next;
      });
      setLocationNote("Address filled from your location. Please check it.");
    } catch {
      setLocationNote("Could not get your location. Please type the address.");
    }
    setLocating(false);
  };

  const onChangeHandler =(event)=>{
    const name = event.target.name;
    const value=event.target.value;
    setData(data=>({...data,[name]:value}))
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
      else await payOnline({...result,url,token,prefill:{name:`${data.firstName} ${data.lastName}`,email:data.email,contact:data.phone}});
    } catch {
      alert("Could not reach the server. Please try again.");
    }
    setPlacing(false);
  }

  const navigate = useNavigate();

  
  useEffect(()=>{
    if (!token || getTotalCartAmount()===0) {
      navigate('/cart')
    } else {
      // Ask for the location only when checkout is really staying open.
      useMyLocation(false);
    }
  },[token])

  return (
    <form onSubmit={placeOrder} className='place-order'> 
        <div className="place-order-left">
          <p className="title">Delivery Information</p>
          <button type='button' className='use-location' disabled={locating} onClick={()=>useMyLocation(true)}>
            {locating ? "Finding your location..." : "📍 Use my current location"}
          </button>
          {locationNote && <p className='location-note'>{locationNote}</p>}
          <p className='location-note'>Address data © OpenStreetMap contributors</p>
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
