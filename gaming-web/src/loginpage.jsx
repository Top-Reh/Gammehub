import axios from 'axios';
import React from 'react'
import { useNavigate } from 'react-router-dom';

function Loginpage() {

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const username = e.target.username.value;
    const password = e.target.password.value;
    console.log('Login submitted:', { username, password });
    if (!username || !password) {
      alert('Please enter both username and password.');
      return;
    }
    try {
      const response = await axios.get('http://localhost:3000/login', {
        params: { username, password }
      });
      const data = response.data;
      console.log('User logged in successfully:', data);
      navigate('/user', { state: { username: data.username, email: data.email, profilePictureUrl: data.profilePictureUrl, usertype: data.usertype } });
    } catch (error) {
      console.error('Error during login:', error);
    }
  }

  return (
    <div className='loginpage w-full h-[83vh] flex flex-row justify-start items-start align-top'>
      <div className='flex-col items-center justify-center bg-black/30 p-8 shadow-md w-1/3 h-full'>
        <h2 className='text-2xl font-bold mb-4'>Login</h2>
        <form onSubmit={handleSubmit}>
            <div className='mb-4'>
            <label className='block text-white-700 text-sm font-bold mb-2' htmlFor='username'>
                Username
            </label>
            <input
                className='shadow appearance-none border rounded w-96 py-2 px-3 text-white-700 leading-tight focus:outline-none focus:shadow-outline'
                id='username'
                name='username'
                type='text'
                placeholder='Username'
            />
            </div>
            <div className='mb-4'>
            <label className='block text-white-700 text-sm font-bold mb-2' htmlFor='password'>
                Password
            </label>
            <input
                className='shadow appearance-none border rounded w-96 py-2 px-3 text-white-700 leading-tight focus:outline-none focus:shadow-outline'
                id='password'
                type='password'
                name='password'
                placeholder='Password'
            />
            </div>
            <button
            className='bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline'
            type='submit'
            >
            Login
            </button>
        </form>
      </div>
    </div>
  )
}

export default Loginpage
