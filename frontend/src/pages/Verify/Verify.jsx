import React, { useContext, useEffect } from 'react'
import './Verify.css';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { StoreContext } from '../../context/StoreContext';
import axios from 'axios';

const Verify = () => {
    const [searchParams] =useSearchParams();
    const orderId= searchParams.get("orderId");
    const {url} =useContext(StoreContext);
    const navigate=useNavigate();
    
    const verifyPayment = async () =>{
        try {
            const token=localStorage.getItem("token");
            const response=await axios.post(url+"/api/order/verify",{orderId},{headers:{token}});
            if(response.data.success){
                // Reload so the emptied cart is fetched again.
                window.location.replace("/myorders");
                return;
            }
            navigate("/cart");
        } catch {
            navigate("/myorders");
        }
    }

    useEffect(()=>{
        verifyPayment();
    },[])
    

  return (
    <div className='verify'>
        <div className="spinner">

        </div>
    </div>
  )
}

export default Verify