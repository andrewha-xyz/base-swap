// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@uniswap/v3-periphery/contracts/interfaces/ISwapRouter.sol";
import "@uniswap/v3-periphery/contracts/interfaces/IQuoterV2.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title SimpleSwap
 * @notice A simple ETH <> USDC swap wrapper for Uniswap v3 on Base
 */
contract SimpleSwap is Ownable {
    ISwapRouter public immutable swapRouter;
    IQuoterV2 public immutable quoter;

    address public constant WETH = 0x4200000000000000000000000000000000000006;
    address public constant USDC = 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913;
    uint24 public constant POOL_FEE = 500; // 0.05%

    event SwappedETHForUSDC(address indexed recipient, uint256 ethIn, uint256 usdcOut);
    event SwappedUSDCForETH(address indexed recipient, uint256 usdcIn, uint256 ethOut);

    error InsufficientOutput(uint256 amountOut, uint256 amountOutMinimum);
    error TransferFailed();
    error ZeroAmount();

    constructor(address _swapRouter, address _quoter) Ownable(msg.sender) {
        swapRouter = ISwapRouter(_swapRouter);
        quoter = IQuoterV2(_quoter);
    }

    /**
     * @notice Swap ETH for USDC
     * @param amountOutMinimum Minimum USDC to receive (slippage protection)
     * @param recipient Address to receive USDC
     */
    function swapETHForUSDC(
        uint256 amountOutMinimum,
        address recipient
    ) external payable returns (uint256 amountOut) {
        if (msg.value == 0) revert ZeroAmount();

        ISwapRouter.ExactInputSingleParams memory params = ISwapRouter.ExactInputSingleParams({
            tokenIn: WETH,
            tokenOut: USDC,
            fee: POOL_FEE,
            recipient: recipient,
            deadline: block.timestamp + 15 minutes,
            amountIn: msg.value,
            amountOutMinimum: amountOutMinimum,
            sqrtPriceLimitX96: 0
        });

        amountOut = swapRouter.exactInputSingle{value: msg.value}(params);

        if (amountOut < amountOutMinimum) revert InsufficientOutput(amountOut, amountOutMinimum);

        emit SwappedETHForUSDC(recipient, msg.value, amountOut);
    }

    /**
     * @notice Swap USDC for ETH
     * @param amountIn Amount of USDC to swap
     * @param amountOutMinimum Minimum ETH to receive (slippage protection)
     * @param recipient Address to receive ETH
     */
    function swapUSDCForETH(
        uint256 amountIn,
        uint256 amountOutMinimum,
        address recipient
    ) external returns (uint256 amountOut) {
        if (amountIn == 0) revert ZeroAmount();

        // Transfer USDC from caller to this contract
        bool success = IERC20(USDC).transferFrom(msg.sender, address(this), amountIn);
        if (!success) revert TransferFailed();

        // Approve router to spend USDC
        IERC20(USDC).approve(address(swapRouter), amountIn);

        ISwapRouter.ExactInputSingleParams memory params = ISwapRouter.ExactInputSingleParams({
            tokenIn: USDC,
            tokenOut: WETH,
            fee: POOL_FEE,
            recipient: address(this), // receive WETH here first
            deadline: block.timestamp + 15 minutes,
            amountIn: amountIn,
            amountOutMinimum: amountOutMinimum,
            sqrtPriceLimitX96: 0
        });

        amountOut = swapRouter.exactInputSingle(params);

        if (amountOut < amountOutMinimum) revert InsufficientOutput(amountOut, amountOutMinimum);

        // Unwrap WETH to ETH and send to recipient
        (bool sent, ) = recipient.call{value: amountOut}("");
        if (!sent) revert TransferFailed();

        emit SwappedUSDCForETH(recipient, amountIn, amountOut);
    }

    /**
     * @notice Get a quote for ETH -> USDC
     * @param ethAmount Amount of ETH in wei
     * @return usdcAmount Expected USDC output
     */
    function getQuoteETHtoUSDC(uint256 ethAmount) external returns (uint256 usdcAmount) {
        IQuoterV2.QuoteExactInputSingleParams memory params = IQuoterV2.QuoteExactInputSingleParams({
            tokenIn: WETH,
            tokenOut: USDC,
            amountIn: ethAmount,
            fee: POOL_FEE,
            sqrtPriceLimitX96: 0
        });
        (usdcAmount, , , ) = quoter.quoteExactInputSingle(params);
    }

    /**
     * @notice Get a quote for USDC -> ETH
     * @param usdcAmount Amount of USDC (6 decimals)
     * @return ethAmount Expected ETH output in wei
     */
    function getQuoteUSDCtoETH(uint256 usdcAmount) external returns (uint256 ethAmount) {
        IQuoterV2.QuoteExactInputSingleParams memory params = IQuoterV2.QuoteExactInputSingleParams({
            tokenIn: USDC,
            tokenOut: WETH,
            amountIn: usdcAmount,
            fee: POOL_FEE,
            sqrtPriceLimitX96: 0
        });
        (ethAmount, , , ) = quoter.quoteExactInputSingle(params);
    }

    // Allow contract to receive ETH (for WETH unwrapping)
    receive() external payable {}

    // Emergency withdraw (owner only)
    function withdrawETH() external onlyOwner {
        (bool success, ) = owner().call{value: address(this).balance}("");
        if (!success) revert TransferFailed();
    }

    function withdrawToken(address token) external onlyOwner {
        IERC20(token).transfer(owner(), IERC20(token).balanceOf(address(this)));
    }
}
