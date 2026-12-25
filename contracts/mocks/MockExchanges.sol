// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IQuoterV2, ISwapRouter} from "../interfaces/IUniswapV3.sol";
import {IUniswapV2Factory, IUniswapV2Pair, IUniswapV2Router} from "../interfaces/IUniswapV2.sol";

/// @dev Constant-product stand-in for the Uniswap V3 quoter and router, one pool per fee tier.
contract MockUniswapV3 is IQuoterV2, ISwapRouter {
    mapping(uint24 fee => mapping(address token => uint256)) public reserves;
    bool public isPaused;

    function addLiquidity(uint24 fee, address token, uint256 amount) external {
        IERC20(token).transferFrom(msg.sender, address(this), amount);
        reserves[fee][token] += amount;
    }

    function setPaused(bool paused) external {
        isPaused = paused;
    }

    function amountOutFor(uint24 fee, address tokenIn, address tokenOut, uint256 amountIn)
        public
        view
        returns (uint256)
    {
        uint256 amountAfterFee = (amountIn * (1_000_000 - fee)) / 1_000_000;
        return (amountAfterFee * reserves[fee][tokenOut]) / (reserves[fee][tokenIn] + amountAfterFee);
    }

    function quoteExactInputSingle(QuoteExactInputSingleParams memory params)
        external
        view
        returns (uint256, uint160, uint32, uint256)
    {
        return (amountOutFor(params.fee, params.tokenIn, params.tokenOut, params.amountIn), 0, 0, 0);
    }

    function exactInputSingle(ExactInputSingleParams calldata params)
        external
        payable
        returns (uint256 amountOut)
    {
        require(!isPaused, "Pool paused");
        amountOut = amountOutFor(params.fee, params.tokenIn, params.tokenOut, params.amountIn);
        reserves[params.fee][params.tokenIn] += params.amountIn;
        reserves[params.fee][params.tokenOut] -= amountOut;
        IERC20(params.tokenIn).transferFrom(msg.sender, address(this), params.amountIn);
        IERC20(params.tokenOut).transfer(params.recipient, amountOut);
    }
}

/// @dev Factory, pair and router for a single Sushiswap pool. Reserves are its token balances.
contract MockSushiswap is IUniswapV2Factory, IUniswapV2Pair, IUniswapV2Router {
    address public immutable token0;
    address public immutable token1;

    constructor(address _token0, address _token1) {
        token0 = _token0;
        token1 = _token1;
    }

    function getPair(address, address) external view returns (address) {
        return address(this);
    }

    function getReserves() external view returns (uint112, uint112, uint32) {
        return (
            uint112(IERC20(token0).balanceOf(address(this))),
            uint112(IERC20(token1).balanceOf(address(this))),
            uint32(block.timestamp)
        );
    }

    function swapExactTokensForTokens(
        uint256 amountIn,
        uint256,
        address[] calldata path,
        address to,
        uint256
    ) external returns (uint256[] memory amounts) {
        uint256 reserveIn = IERC20(path[0]).balanceOf(address(this));
        uint256 reserveOut = IERC20(path[1]).balanceOf(address(this));
        uint256 amountInWithFee = amountIn * 997;
        amounts = new uint256[](2);
        amounts[0] = amountIn;
        amounts[1] = (amountInWithFee * reserveOut) / (reserveIn * 1000 + amountInWithFee);
        IERC20(path[0]).transferFrom(msg.sender, address(this), amountIn);
        IERC20(path[1]).transfer(to, amounts[1]);
    }
}
