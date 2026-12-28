import React from 'react'
import './Header.css';


const Header = () => {
  return (
    <div className='header'>
        <div className="header-contents">
            <h2>Order your favourite food here</h2>
            <p>Choose from a diverse menu of dishes made with fine ingredients and culinary expertise. We aim to satisfy your cravings, one delicious meal at a time.</p>
        <a href='#explore-menu'><button>View Menu</button></a>
        </div>
    </div>
  )
}

export default Header