import { createContext,  useEffect,  useState } from "react";
import axios from 'axios'
;
export const StoreContext=createContext(null)

const StoreContextProvider=(props)=>{

    const [cartItems,setCartItems] = useState({});
    const [showLogin,setShowLogin] = useState(false);
    const url=import.meta.env.VITE_API_URL || "http://localhost:4000";
    // Read at once, so a logged-in customer is never asked to log in while the menu loads.
    const [token,setToken]=useState(()=>localStorage.getItem("token") || "")

    const [food_list,setFoodList] = useState([]);

    
    const addToCart = async (itemId)=> {
        // Ordering needs an account, so ask for it before anything goes into the cart.
        if(!token){
            setShowLogin(true);
            return;
        }
        if(!cartItems[itemId]){
            setCartItems((prev)=>({...prev,[itemId]:1}))
        }else{
            setCartItems((prev)=>({...prev,[itemId]:prev[itemId]+1}))
        }
        if(token){
            await axios.post(url+"/api/cart/add",{itemId},{headers:{token}});
        }
    }

    const removeFromCart = async (itemId)=>{
        setCartItems((prev)=>({...prev,[itemId]:prev[itemId]-1}))
        if(token){
            await axios.post(url+"/api/cart/remove",{itemId},{headers:{token}})
        }
    }

    const getTotalCartAmount=()=>{
        let totalAmount =0;
        for(const item in cartItems){
            if(cartItems[item]>0){
                let itemInfo=food_list.find((product)=>product._id===item);
                // The item may have been removed from the menu, or the menu may still be loading.
                if(itemInfo) totalAmount +=itemInfo.price*cartItems[item];
            }
        }
        return totalAmount;
    }

    const fetchFoodList= async () => {
        const response=await axios.get(url+"/api/food/list");
        setFoodList(response.data.data);
    }

    const loadCartData= async (token) => {
        const response=await axios.post(url+"/api/cart/get",{},{headers:{token}})
        if(response.data.success){
            setCartItems(response.data.cartData);
        }else{
            // The saved login has expired.
            localStorage.removeItem("token");
            setToken("");
        }
    }

    useEffect(()=>{

        async function loadData(){
            await fetchFoodList();
        }
        loadData();
    },[])

    // Load the saved cart after login, and clear it on logout.
    useEffect(()=>{
        if(token) loadCartData(token);
        else setCartItems({});
    },[token])

    const contextValue={
        showLogin,
        setShowLogin,
        food_list,
        cartItems,
        setCartItems,
        addToCart,
        removeFromCart,
        getTotalCartAmount,
        url,
        token,
        setToken
    }
    return(
        <StoreContext.Provider value={contextValue}>
            {props.children}
        </StoreContext.Provider>
    )
}

export default StoreContextProvider;
