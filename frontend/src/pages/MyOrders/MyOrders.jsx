import React, { useContext, useEffect, useState } from 'react'
import './MyOrders.css';
import { StoreContext } from '../../context/StoreContext';
import axios from 'axios';
import { assets } from '../../assets/assets';
import { payOnline } from '../../lib/payment';

const MyOrders = () => {

    const {url,token}=useContext(StoreContext);
    const [data,setData]=useState([]);
    const [busy,setBusy]=useState("");

    const fetchOrders = async ()=>{
        const respone=await axios.post(url+"/api/order/userorders",{},{headers:{token}});
        setData(respone.data.data || []);
    } 

    // Runs "pay" or "cancel" for one pending order, then reloads the list.
    const orderAction = async (action,orderId)=>{
        if(action==="cancel" && !window.confirm("Cancel this order?")) return;
        setBusy(orderId);
        try {
            const {data:result}=await axios.post(url+"/api/order/"+action,{orderId},{headers:{token}});
            if(!result.success) alert(result.message);
            else if(result.checkout) await payOnline({...result,url,token});
            await fetchOrders();
        } catch {
            alert("Could not reach the server. Please try again.");
        }
        setBusy("");
    }

    useEffect(()=>{
        if(token){
            fetchOrders();
        }
    },[token])


  return (
    <div className='my-orders'>
        <h2>My Orders</h2>
        <div className="container">
            {data.map((order,index)=>{
                return(
                    <div key={index} className='my-orders-order'>
                        <img src={assets.parcel_icon} alt="" />
                        <p>{order.items.map((item,index)=>{
                            if(index===order.items.length-1){
                                return item.name+"x"+item.quantity
                            }
                            else{
                                return item.name+"x"+item.quantity+", " 
                            }
                        })}</p>
                        <p>₹{order.amount}.00</p>
                        <p>Item:{order.items.length}</p>
                        <p><span>&#x25cf;</span> <b>{order.cancelled
                            ? "Cancelled" + (order.refundStatus==="refunded" ? " (refunded)" : order.refundStatus==="due" ? " (refund pending)" : "")
                            : order.payment || order.paymentMethod==="cod" ? order.status : "Payment pending"}</b></p>
                        {!order.cancelled && !order.payment && order.paymentMethod!=="cod"
                            ? <div className="order-actions">
                                <button disabled={busy===order._id} onClick={()=>orderAction("pay",order._id)}>Pay now</button>
                                <button disabled={busy===order._id} onClick={()=>orderAction("cancel",order._id)}>Cancel</button>
                              </div>
                            : <button onClick={fetchOrders}>Track Order</button>}
                    </div>
                )
            })}
        </div>
    </div>
  )
}

export default MyOrders
